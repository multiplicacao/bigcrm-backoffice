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
    contas ||--o| contas_cadastros : "conta"
    contas ||--o{ crm_funis : "conta"
    contas ||--o{ crm_leads : "conta"
    contas ||--o{ crm_negocios : "conta"
    contas ||--o{ ferramenta_paginas : "conta"
    contas ||--o{ usuarios_acessos : "conta"
    usuarios ||--o{ usuarios_acessos : "usuario"
    contas ||--o{ ia_uso : "conta"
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
    contas ||--o{ websites : "conta"
    websites ||--o{ websites_paginas : "website"
    websites ||--o{ websites_visitas : "website"
    contas ||--o{ ferramenta_noticias : "conta"
    websites ||--o{ ferramenta_noticias : "website (NULL = todos)"
    ferramenta_noticias_categorias ||--o{ ferramenta_noticias : "categoria"
    websites ||--o{ ferramenta_noticias_categorias : "website"
```

## Tabelas usadas pelo BackOffice

| Tabela | Lê | Grava | Onde |
|---|---|---|---|
| `contas` | ✔ | `plano`, `status`, `plano_expirar` (cobrança) | dashboard, contas, pagamentos, sac |
| `contas_planos` | ✔ | insert/update | planos, contas, dashboard, pagamentos |
| `contas_cadastros` | ✔ | — | contas/detalhe |
| `crm_funis`, `crm_leads`, `crm_negocios` | ✔ | — | contas/detalhe (dashboard) |
| `ferramenta_paginas` | ✔ | — | contas/detalhe (dashboard: contagem) |
| `usuarios_acessos` | ✔ | — | contas/detalhe (últimos logins) |
| `ia_uso` | ✔ | — | contas/detalhe (créditos e custo da IA) |
| `contas_pagamentos` | ✔ | — | pagamentos |
| `vindi_config` | ✔ | tokens cifrados, ambiente, tolerância, segredo do webhook | vindi |
| `vindi_assinaturas` | ✔ | insert/update de `status`, `dia_vencimento`, `proxima_cobranca_em` | contas/detalhe |
| `vindi_cobrancas` | ✔ | — | pagamentos/vindi, contas/detalhe |
| `usuarios` | ✔ | `perfil`, `status` | usuarios, dashboard (total), contas/detalhe, sac |
| `projetos` | ✔ | — | projetos, clientes/detalhe, tarefas, dashboard (total), contas/detalhe |
| `clientes` | ✔ | — | clientes, projetos, contas/detalhe |
| `tarefas` | ✔ | — | tarefas, projetos, clientes/detalhe, dashboard (contagem) |
| `ferramenta_paginas_modelos` | ✔ | insert/update/delete | paginas-modelos |
| `websites` | ✔ | — | websites, noticias |
| `websites_paginas` | ✔ | — | websites/detalhe |
| `websites_visitas` | ✔ | — | websites (visitas de 30 dias) |
| `ferramenta_noticias` | ✔ | — | noticias, websites/detalhe |
| `ferramenta_noticias_categorias` | ✔ | — | noticias, websites/detalhe |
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
| `status` | texto `'ativo'` / `'pendente'` / `'inativo'` | **editável**. `'pendente'` = criada pelo cadastro do site e ainda não ativada (o painel recusa o login). Qualquer outro valor que não `'ativo'`/`'pendente'` é tratado como inativo |
| `valor_hora` | decimal | exibição |
| `chave_unica` | texto | exibição (slug das landing pages do painel) |

As demais colunas (`ferramenta_*`, `tema_*`, `bloquear_painel`, `creditos`…) são do painel e o BackOffice não as usa.

### `crm_funis`, `crm_leads`, `crm_negocios`, `ferramenta_paginas`
Só leitura, para o dashboard da conta. `crm_funis.status`: 1 ativo, 0 inativo. `crm_negocios.status`: 0 em aberto, 1 ganho, 2 perdido; `valor` (numérico) somado como `DECIMAL(15,2)`; ganho no mês pela `negocio_ganho_data`. `ferramenta_paginas` são as landing pages do painel (só contadas).

### `usuarios_acessos`
Criada pelo bigcrm-painel (`migrations/20261208_usuarios_acessos.sql`): uma linha por login no painel. `id, usuario, conta, data_acesso, ip, navegador, sistema_operacional, dispositivo, user_agent`. O BackOffice mostra os 10 últimos da conta. Sem histórico anterior ao deploy do painel; se a tabela não existir, o card avisa.

### `ia_uso`
Criada pelo bigcrm-painel (`migrations/20261208_ia_uso.sql`): uma linha por resposta da API do Claude (hoje, geração de landing page). `id, conta, usuario, data_cadastro, recurso, referencia, modelo, input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens, custo_usd, creditos, stop_reason, usage_json`. `custo_usd` é estimado pelo painel (`config/claude.js`, tabela de preços por modelo); `creditos` é o que ficou debitado (0 quando devolvido). O saldo fica em `contas.creditos`. Se a tabela não existir, o card avisa.

### `contas_cadastros`
Criada pelo bigcrm-painel (`migrations/20261207_contas_cadastros.sql`), gravada pelo cadastro do site (`POST /site/cadastro`). O BackOffice só lê, no detalhe da conta.

| Campo | Tipo | Descrição |
|---|---|---|
| `conta` | bigint → `contas.id` | conta criada |
| `usuario` | bigint → `usuarios.id` | usuário gestor criado |
| `nome`, `email`, `telefone`, `empresa`, `site` | texto | dados informados no passo 1 |
| `plano` | texto `starter` / `business` / `enterprise` | plano escolhido no passo 2 |
| `plano_valor` | decimal | mensalidade mostrada no site |
| `servicos` | texto | `consultoria`, `website` separados por vírgula (vazio = nenhum) |
| `lead` | bigint → `crm_leads.id` | lead criado na conta 1 para o comercial |
| `ip`, `user_agent`, `data_cadastro` | | origem e data |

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

### `vindi_config`
Linha única (`id = 1`), criada vazia por `config/vindiTabelas.js` (ou pela migration do painel). `ambiente` (`sandbox`/`producao`), `token_account_cifrado`, `reseller_token_cifrado` e `webhook_secret_cifrado` (AES-256-GCM com `VINDI_SECRETS_KEY`, formato `v1:` + base64), `dias_tolerancia` (padrão 2), `atualizado_em`, `atualizado_por`. Escrita só por `/vindi`; o painel lê.

### `vindi_assinaturas`
Uma linha por conta (`conta_id` UNIQUE). O BackOffice grava só `status` (`ativa`/`isenta`/`cancelada`), `dia_vencimento`, `proxima_cobranca_em`, `tentativas_ciclo_atual = 0` e, na criação, `forma_pagamento = 'indefinida'` (o painel sobrescreve quando o cliente paga). Os demais campos (cartão, dados de cobrança, endereço, CPF/CNPJ cifrado) são do painel. Conta ativa **sem** linha aqui nunca é bloqueada.

### `vindi_cobrancas`
Uma linha por tentativa de cobrança (`assinatura_id`, `conta_id`, `vindi_transaction_id`, `status`: `pendente`/`aguardando_pagamento`/`aprovada`/`reprovada`/`erro`, `forma_pagamento`, `valor`, `tentativa`, `vencimento`, `pago_em`, `erro` e os payloads). O BackOffice só lê.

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

### `websites`, `websites_paginas`, `websites_visitas`
Só leitura (o painel cria e edita em Marketing → Websites).
- `websites`: `id, conta, nome, titulo, url_dominio, descricao, status, data_cadastro, usuario_cadastro`. `status = 1` ativo; qualquer outro valor é inativo, como no painel. `url_dominio` só vira link se for `http`/`https` (`urlSegura`).
- `websites_paginas`: `id, website, nome, slug, conteudo, meta_title, meta_description, status, ordem, data_cadastro`. O `conteudo` é o HTML da página e pode ter vários MB (imagens em base64): a tela lê só `LENGTH(conteudo)` e busca o HTML na prévia (`GET /websites/:id/paginas/:paginaId`).
- `websites_visitas`: uma linha por página vista, gravada pelo script de rastreamento dos sites (fora dos dois sistemas). O BackOffice conta visitas, visitantes únicos (`COALESCE(visitante, ip)`) e sessões dos últimos 30 dias e agrupa por `pagina_path` e `referer_dominio` (vazio = acesso direto). Índice `(website, data_visita)`.

### `ferramenta_noticias`, `ferramenta_noticias_categorias`
Só leitura (o painel cria em Marketing → Notícias).
- `ferramenta_noticias`: `id, conta, website, categoria, titulo, subtitulo, noticia, foto, publicar_blog, publicar_areacliente, data_cadastro, usuario_cadastro`. `publicar_blog = 1` aparece no blog do website; `publicar_areacliente = 1` na área do cliente. `website = NULL` vale para todos os sites da conta. `noticia` é HTML sanitizado pelo painel, mostrado num iframe `sandbox` sem scripts. `foto` é URL absoluta do storage do painel.
- `ferramenta_noticias_categorias`: `id, conta, website, nome`. O BackOffice lê só o `nome`.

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
| 2026-12-08 | Cobrança Vindi: criação idempotente de `vindi_config`, `vindi_assinaturas` e `vindi_cobrancas` (mesmo DDL da migration do painel); `contas.status` ganha `'inadimplente'`; o detalhe da conta grava `vindi_assinaturas` e `contas.plano_expirar`. |
| 2026-12-08 | Dashboard da conta: leitura de `crm_funis`, `crm_leads`, `crm_negocios`, `ferramenta_paginas`, `contas.creditos` e das novas `usuarios_acessos` e `ia_uso` (criadas pelo painel). Nenhuma escrita. |
| 2026-12-07 | Leitura de `websites`, `websites_paginas`, `websites_visitas`, `ferramenta_noticias` e `ferramenta_noticias_categorias` (módulos Websites e Notícias e blog). Nenhuma escrita. |
| 2026-12-07 | `contas.status` ganha `'pendente'` (cadastro do site; filtro, badge e edição em Contas) e `contas_cadastros` (criada pelo painel) passa a ser lida no detalhe da conta. |
| 2026-12-06 | Telas para as 13 tabelas: `usuarios` passa a receber escrita de `perfil`/`status`; `sac_chamados_situacoes` ganha cadastro (insert/update/delete); `backoffice_sessoes` ganha leitura e exclusão (sessões ativas) e metadados `ip`/`navegador`/`inicio`. |
| 2026-12-06 | Criada a versão visual `banco-de-dados.html`, com as colunas lidas do `information_schema`. |
| 2026-12-06 | Estrutura inicial: BackOffice passa a usar o MySQL do painel; senhas de `administradores` passam a bcrypt (conversão no login). |
