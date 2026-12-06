# Arquitetura do banco de dados

- **SGBD:** MySQL 9.7 (serviço `bigcrm-database` no Easy Panel, banco `bigcrm-database`), o **mesmo banco do bigcrm-painel** (`C:\Node\bigcrm-painel\docs\BANCO_DE_DADOS.md` descreve todas as tabelas).
- **Acesso:** `config/db.js`, pool `mysql2/promise` com 5 conexões e SQL parametrizado direto nas rotas.
- **Migrations:** o BackOffice **não altera a estrutura** do banco. A única tabela própria é `backoffice_sessoes`, criada automaticamente pelo `express-mysql-session`.
- **Conexão:** dentro do Easy Panel use o host interno `server_bigcrm-database:3306`. De fora (desenvolvimento local), use o **IP do VPS** `217.216.54.2` na porta externa `3313`. O host `vpsprojetos.multiplicacao.com.br` passa pelo proxy da Cloudflare e não aceita conexões MySQL (dá timeout).
- **Fuso:** `process.env.TZ = 'America/Sao_Paulo'` em `app.js`, igual ao painel.

> **Versão visual:** [banco-de-dados.html](banco-de-dados.html) tem o diagrama interativo, os fluxogramas (login, SAC, conta/plano, modelos) e o dicionário pesquisável. Ela usa `../public/css/tokens.css`, então abra a partir do repositório. Ao mudar algo aqui, atualize também o objeto `TABELAS` dela.

> Os tipos abaixo vêm do dump do Supabase (`bigcrm-painel/mysql-migration/data`) e do uso no código. Para o tipo exato, use `SHOW CREATE TABLE <tabela>`.

## Diagrama entidade-relacionamento

Vínculos lógicos (coluna com o id). As tabelas herdadas quase não têm FK real.

```mermaid
erDiagram
    contas_planos ||--o{ contas : "plano"
    contas ||--o{ usuarios : "conta"
    contas ||--o{ projetos : "conta"
    contas ||--o{ clientes : "conta"
    clientes ||--o{ projetos : "cliente"
    contas ||--o{ tarefas : "conta"
    projetos ||--o{ tarefas : "projeto"
    usuarios ||--o{ tarefas : "usuario (responsável)"
    clientes ||--o{ tarefas : "cliente"
    sac_chamados_situacoes ||--o{ sac_chamados : "situacao (0 = Aberto, fora da tabela)"
    contas ||--o{ contas_pagamentos : "conta"
    contas_planos ||--o{ contas_pagamentos : "plano"
    contas ||--o{ sac_chamados : "conta"
    usuarios ||--o{ sac_chamados : "usuario"
    sac_chamados ||--o{ sac_chamados_interacoes : "chamado"
    administradores ||--o{ sac_chamados_interacoes : "administrador (NULL = cliente)"
    administradores ||--o{ administradores_acessos : "administrador"
```

## Tabelas usadas pelo BackOffice

| Tabela | Lê | Grava | Onde |
|---|---|---|---|
| `contas` | ✔ | `plano`, `status` | dashboard, contas, pagamentos, sac |
| `contas_planos` | ✔ | insert/update | planos, contas, dashboard, pagamentos |
| `contas_pagamentos` | ✔ | — | pagamentos |
| `usuarios` | ✔ | `perfil`, `status` | usuarios, dashboard (total), contas/detalhe, sac |
| `projetos` | ✔ | — | projetos, clientes/detalhe, tarefas, dashboard (total), contas/detalhe |
| `clientes` | ✔ | — | clientes, projetos, contas/detalhe |
| `tarefas` | ✔ | — | tarefas, projetos, clientes/detalhe, dashboard (contagem) |
| `ferramenta_paginas_modelos` | ✔ | insert/update/delete | paginas-modelos |
| `administradores` | ✔ | insert/update (e a senha convertida para bcrypt no login) | login, administradores |
| `administradores_acessos` | ✔ | insert a cada login | login, administradores (último acesso) |
| `sac_chamados` | ✔ | `situacao` | dashboard, sac |
| `sac_chamados_interacoes` | ✔ | insert (resposta do administrador) | sac |
| `sac_chamados_situacoes` | ✔ | insert/update/delete | sac (situações, lista, detalhe) |
| `backoffice_sessoes` | ✔ | ✔ (e delete ao encerrar sessão) | sessão (automático), sessoes |

### `contas`
A empresa cliente (tenant) do Big CRM.

| Campo | Tipo | Uso no BackOffice |
|---|---|---|
| `id` | bigint PK | — |
| `data_cadastro` | datetime | ordenação, exibição |
| `nome` | texto | busca, exibição |
| `plano` | int → `contas_planos.id` | **editável** em `/contas/:id` |
| `plano_expirar` | data | exibição |
| `status` | texto `'ativo'` / `'inativo'` | **editável**. Qualquer valor diferente de `'ativo'` é tratado como inativo |
| `valor_hora` | decimal | exibição |
| `chave_unica` | texto | exibição (slug das landing pages do painel) |

As demais colunas (`ferramenta_*`, `tema_*`, `bloquear_painel`, `creditos`…) são do painel e o BackOffice não as usa.

### `contas_planos`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | bigint PK | |
| `nome` | texto | obrigatório, até 100 caracteres |
| `descricao` | texto | opcional |
| `valor` | decimal | mensalidade em R$ (≥ 0) |
| `usuarios` | int | limite de usuários |
| `clientes` | int | limite de clientes |
| `projetos` | int | limite de projetos |
| `espaco` | int | limite de espaço em **GB** (o painel compara em GB; o BackOffice antigo dizia "MB" por engano) |
| `data_cadastro` | datetime | gravado com `NOW()` |

### `contas_pagamentos`
`id, data_cadastro, conta, usuario, plano, valor, metodo_pagamento, descricao, status`. O `status` é texto livre (`pago`/`complete`, `pendente`/`pending`, `cancelado`/`canceled`), comparado sem diferenciar maiúsculas. O BackOffice só lê esta tabela.

### `ferramenta_paginas_modelos`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | bigint PK | |
| `nome` | texto | obrigatório |
| `descricao` | texto | opcional |
| `categoria` | texto | agrupa os modelos no editor do painel (`ORDER BY categoria, nome`) |
| `html_conteudo` | texto longo | HTML completo da landing page |
| `data_cadastro` | datetime | `NOW()` |
| `conta`, `usuario_cadastro`, `pagina` | int | herdados; ficam `NULL` nos modelos criados pelo BackOffice |

### `usuarios`
Criados pelo painel. O BackOffice lê `id, conta, nome, email, perfil, status, data_cadastro` e grava só `perfil` (`gestor`/`lider`/`vendedor`) e `status` (`1` ativo, `-1` excluído), sem deixar a conta sem gestor ativo. Não lê nem grava `senha`.

### `clientes`, `projetos`, `tarefas`
Só leitura. `clientes.status`: 1 ativo, 0 inativo. `projetos.status`: 0 cancelado, 1 não iniciado, 2 em andamento, 3 concluído. `tarefas`: `realizada = 1` concluída; pendente com `data_planejada` no passado = atrasada.

### `administradores`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | bigint PK | |
| `nome` | texto | obrigatório |
| `email` | texto | único (verificado na aplicação, sem diferenciar maiúsculas) |
| `celular` | texto | opcional |
| `senha` | texto | hash bcrypt (`$2a$`/`$2b$`). Valores legados em texto puro viram hash no próximo login |
| `data_cadastro` | datetime | `NOW()` |

### `administradores_acessos`
`id, data_cadastro, administrador, ip`. Uma linha por login bem-sucedido, com o IP real.

### `sac_chamados`
`id, data_cadastro, conta, usuario, categoria, situacao, assunto, descricao, nota`.

| `situacao` | Significado |
|---|---|
| `NULL` ou `0` | Aberto |
| `1` | Em andamento |
| `2` | Fechado (o painel grava 2 quando o cliente finaliza o chamado com `nota` de 1 a 5) |

### `sac_chamados_situacoes`
`id` (bigint AUTO_INCREMENT), `nome`, `data_cadastro` (NOT NULL). Cadastro em `/sac/situacoes`; regras em `config/sac.js`:
- `0`/`NULL` (Aberto) não fica na tabela: o AUTO_INCREMENT nunca gera 0.
- `1` e `2` valem com os nomes padrão enquanto não forem gravados; renomear grava a linha com o id fixo (`INSERT … ON DUPLICATE KEY UPDATE`). Não podem ser excluídos.
- Situações novas recebem `max(id) + 1`, nunca menos que 3 (gravado explicitamente).
- Exclusão bloqueada enquanto houver chamado na situação.

### `sac_chamados_interacoes`
`id, data_cadastro, chamado, descricao, administrador`. `administrador = NULL` indica mensagem do cliente (gravada pelo painel). O BackOffice grava as respostas com o id do administrador logado.

### `backoffice_sessoes`
`session_id, expires, data`. Criada e limpa automaticamente pelo `express-mysql-session`, separada da tabela `sessions` do painel. O `data` (JSON) guarda `admin { id, nome, email }`, `ip`, `navegador` e `inicio`, lidos pela tela de sessões ativas. O `session_id` nunca é mostrado (a tela usa um trecho do SHA-256).

## Histórico de alterações

| Data | Alteração |
|---|---|
| 2026-12-06 | Telas para as 13 tabelas: `usuarios` passa a receber escrita de `perfil`/`status`; `sac_chamados_situacoes` ganha cadastro (insert/update/delete); `backoffice_sessoes` ganha leitura e exclusão (sessões ativas) e metadados `ip`/`navegador`/`inicio`. |
| 2026-12-06 | Criada a versão visual `banco-de-dados.html`, com as colunas lidas do `information_schema`. |
| 2026-12-06 | Estrutura inicial: BackOffice passa a usar o MySQL do painel; senhas de `administradores` passam a bcrypt (conversão no login). |
