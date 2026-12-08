# Módulo: Contas

## Objetivo
Consultar as empresas clientes do Big CRM, ver o dashboard de cada uma (uso dos módulos, negócios, logins, créditos e custo da IA) e alterar o plano e o status. **CRUD real sem criação**: as contas nascem no cadastro do site (www.bigcrm.app.br/cadastro → `POST /site/cadastro` do bigcrm-painel) com status `pendente`, e é aqui que o time as ativa. A edição é em **rota própria** (`/contas/:id`).

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/contas/listar.js` | GET `/contas` com filtros e paginação |
| `routes/contas/detalhe.js` | GET `/contas/:id` e POST `/contas/:id` (edição) |
| `views/contas/listar.ejs` | Filtros e tabela |
| `views/contas/detalhe.ejs` | Dashboard (8 indicadores, cards Negócios, Créditos e IA, Últimos logins), dados, aviso de conta pendente, card "Cadastro pelo site", formulário de plano/status, totais, usuários, projetos e clientes |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/contas` | GET | Lista. Query: `q` (nome ou ID), `plano` (id), `status` (`ativo`/`pendente`/`inativo`), `pag` |
| `/contas/:id` | GET | Detalhe. `?salvo=1` mostra a mensagem de sucesso |
| `/contas/:id` | POST | Salva `plano` e `status` (form urlencoded) |

## Funções

### `GET /contas` (`listar.js`)
- **WHERE dinâmico:** `q` numérico busca `id = q OR nome LIKE %q%`; texto busca só o nome. `status=pendente` traz só `'pendente'`; `status=inativo` inclui `NULL` e qualquer valor que não seja `'ativo'` nem `'pendente'`. O badge usa `statusConta()` de `config/rotulos.js`.
- **Paginação:** 50 por página (`POR_PAGINA`), com o total para o partial `paginacao.ejs`.
- **Render:** `contas/listar` com `{ contas, planos, filtros, paginacao }`.

### `carregar(id)` (`detalhe.js`)
- **Descrição:** carrega a conta com o nome do plano e, em paralelo, usuários (exceto excluídos, `status = -1`), até 50 projetos, até 50 clientes, os totais de projetos/clientes e a lista de planos.
- **Retorno:** `{ conta, usuarios, projetos, clientes, totais, planos, cadastro, painel }`, ou `null` quando a conta não existe (vira 404).

### `carregarPainel(id)` (`detalhe.js`)
- **Indicadores** (uma consulta com subconsultas): funis (`crm_funis`, e quantos com `status = 1`), leads (`crm_leads`, total e últimos 30 dias), websites, páginas (`ferramenta_paginas`, as landing pages do painel; e `websites_paginas` dos sites da conta), notícias (`ferramenta_noticias`), acessos aos sites (`websites_visitas` dos sites da conta, total e 30 dias) e o saldo `contas.creditos`. Clientes e usuários vêm de `carregar`.
- **Negócios** (`crm_negocios`, `status` 0 aberto · 1 ganho · 2 perdido): ganhos e valor ganho (total e no mês, por `negocio_ganho_data`), em aberto e valor, perdidos. A view calcula ticket médio (valor ganho ÷ ganhos) e taxa de conversão (ganhos ÷ (ganhos + perdidos)). `valor` é somado com `CAST(... AS DECIMAL(15,2))`.
- **Últimos logins:** 10 mais recentes de `usuarios_acessos` com o nome do usuário, navegador, sistema, dispositivo e IP.
- **Créditos e IA** (`ia_uso`): gerações, créditos usados (total e no mês), custo estimado da API do Claude em US$ (total e no mês), tokens de entrada (inclui cache) e saída, e os 5 usos mais recentes ("devolvido" quando `creditos = 0`).
- **`consultaOpcional(sql, params, padrao)`:** `usuarios_acessos` e `ia_uso` são criadas por migrations do bigcrm-painel (`20261208_*`). Enquanto não existirem, a consulta devolve `padrao` com `existe: false` e o card mostra um aviso, em vez de derrubar a página. Os dois registros só têm dados a partir do deploy do painel com essas migrations.

### `carregarCadastro(id)` (`detalhe.js`)
- **Descrição:** último registro de `contas_cadastros` da conta (nome, e-mail, telefone, empresa, site, plano escolhido e valor, serviços de implementação, lead, data). `null` para conta que não veio do site ou se a tabela ainda não existe no banco (`ER_NO_SUCH_TABLE`).
- **Exibição:** card "Cadastro pelo site" no detalhe, com os rótulos `PLANOS_SITE` e `SERVICOS_SITE` de `config/rotulos.js`.

### `renderizar(res, dados, extra)` (`detalhe.js`)
- Renderiza `contas/detalhe` com `erro` e `salvo` por padrão.

### `POST /contas/:id` (`detalhe.js`)
- **Validação:** `plano` precisa existir em `contas_planos`; `status` precisa ser um de `STATUS_CONTA` (`ativo`, `pendente`, `inativo`). Com erro, a página volta com a mensagem (400).
- **Grava:** `UPDATE contas SET plano, status`.
- **Resposta:** redireciona para `/contas/:id?salvo=1`.

## Regras de negócio
- O BackOffice não cria nem exclui contas.
- Conta `pendente` (cadastro do site) não consegue entrar no painel: mudar o status para **Ativo** (e ajustar o plano, se o `contas_planos` correspondente não existia no cadastro) libera o login do usuário gestor criado no cadastro.
- Listas de projetos e clientes limitadas a 50 itens, com "Mostrando X de Y" quando há mais.

## Tabelas utilizadas
`contas` (lê, inclusive `creditos`; grava `plano` e `status`), `contas_planos`, `contas_cadastros`, `usuarios`, `projetos`, `clientes`, `crm_funis`, `crm_leads`, `crm_negocios`, `websites`, `websites_paginas`, `websites_visitas`, `ferramenta_paginas`, `ferramenta_noticias`, `usuarios_acessos`, `ia_uso` (todas só leitura, exceto `contas`).

## Ligações com outras telas
Os indicadores levam às listas filtradas pela conta (`/clientes`, `/usuarios`, `/websites`, `/noticias` com `?conta=<id>`). O detalhe da conta leva às telas dos dados dela: "Gerenciar usuários" (`/usuarios?conta=<id>&status=todos`), cada projeto (`/projetos/:id`) e cada cliente (`/clientes/:id`), e "Ver todos" para as listas filtradas pela conta. Perfil, status de usuário e status de projeto/cliente usam os rótulos de `config/rotulos.js`.
