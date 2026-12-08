# Módulo: Pagamentos

## Objetivo
Consultar o histórico de pagamentos das contas (`contas_pagamentos`, anterior à Vindi) e, em `/pagamentos/vindi`, as mensalidades cobradas pela Vindi (`vindi_cobrancas`). **Leitura**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/pagamentos/listar.js` | GET `/pagamentos` com filtros e paginação |
| `views/pagamentos/listar.ejs` | Filtros e tabela (botão para as mensalidades da Vindi) |
| `routes/pagamentos/vindi.js` | GET `/pagamentos/vindi` com filtros e paginação |
| `views/pagamentos/vindi.ejs` | Filtros e tabela das mensalidades |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/pagamentos/vindi` | GET | Query: `q` (ID ou nome da conta), `status` (`aprovada`, `pendente`, `aguardando_pagamento`, `reprovada`, `erro`), `pag` |
| `/pagamentos` | GET | Query: `q` (ID do pagamento, ID da conta, nome da conta ou descrição), `status`, `pag` |

## Funções

### `GET /pagamentos`
- **WHERE dinâmico:** `q` numérico busca `pg.id`, `pg.conta`, o nome da conta e a descrição; texto busca o nome da conta e a descrição. `status` é comparado em minúsculas.
- **Joins:** `contas` (nome) e `contas_planos` (nome do plano).
- **Filtro de status:** as opções vêm dos valores distintos que existem na tabela.
- **Paginação:** 50 por página.

### `GET /pagamentos/vindi`
- **Fonte:** `vindi_cobrancas` com `contas` (nome), mais recentes primeiro, 50 por página. Mostra data, conta, vencimento, valor, forma (cartão/PIX), tentativa, status (o motivo do erro aparece no `title` do selo), pago em e id da transação na Vindi.
- **Tabela ausente** (`ER_NO_SUCH_TABLE`): mostra estado vazio em vez de erro.

### `badgeStatus(s)` (inline na view)
- `pago`/`complete`/`paid` → `badge-success`; `pendente`/`pending` → `badge-warning`; `cancelado`/`canceled` → `badge-danger`; outros → `badge-muted`.

## Regras de negócio
- Somente leitura. O nome da conta leva para `/contas/:id`.

## Tabelas utilizadas
`contas_pagamentos`, `contas`, `contas_planos`, `vindi_cobrancas`.
