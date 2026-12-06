# Módulo: Pagamentos

## Objetivo
Consultar o histórico de pagamentos das contas. **Leitura**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/pagamentos/listar.js` | GET `/pagamentos` com filtros e paginação |
| `views/pagamentos/listar.ejs` | Filtros e tabela |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/pagamentos` | GET | Query: `q` (ID do pagamento, ID da conta, nome da conta ou descrição), `status`, `pag` |

## Funções

### `GET /pagamentos`
- **WHERE dinâmico:** `q` numérico busca `pg.id`, `pg.conta`, o nome da conta e a descrição; texto busca o nome da conta e a descrição. `status` é comparado em minúsculas.
- **Joins:** `contas` (nome) e `contas_planos` (nome do plano).
- **Filtro de status:** as opções vêm dos valores distintos que existem na tabela.
- **Paginação:** 50 por página.

### `badgeStatus(s)` (inline na view)
- `pago`/`complete`/`paid` → `badge-success`; `pendente`/`pending` → `badge-warning`; `cancelado`/`canceled` → `badge-danger`; outros → `badge-muted`.

## Regras de negócio
- Somente leitura. O nome da conta leva para `/contas/:id`.

## Tabelas utilizadas
`contas_pagamentos`, `contas`, `contas_planos`.
