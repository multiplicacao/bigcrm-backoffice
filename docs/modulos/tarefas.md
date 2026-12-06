# Módulo: Tarefas

## Objetivo
Consultar as tarefas de todas as contas, com destaque para as atrasadas. **Leitura**: tarefas são criadas e concluídas no bigcrm-painel.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/tarefas/listar.js` | GET `/tarefas`: filtros e paginação |
| `views/tarefas/listar.ejs` | Filtros e tabela (links para conta e projeto) |
| `config/rotulos.js` | `situacaoTarefa(t)` |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/tarefas` | GET | Query: `q` (nome ou descrição), `conta`, `projeto` (vem do detalhe do projeto), `situacao` (`pendentes`, `atrasadas`, `concluidas`), `pag`. 50 por página, data planejada mais recente primeiro |

## Funções

### `situacaoTarefa(t)` (`config/rotulos.js`)
- `realizada = 1` → **Concluída** (`badge-success`).
- Senão, com `data_planejada` no passado → **Atrasada** (`badge-danger`).
- Senão → **Pendente** (`badge-warning`).

### `GET /tarefas`
- Os filtros de situação usam a mesma regra no SQL (`realizada`, `data_planejada < NOW()`).
- Junta `contas`, `usuarios` (responsável) e `projetos`.

## Regras de negócio
- `tarefas.status` aponta para `tarefas_status`, cadastrada por conta no painel (hoje vazia); o BackOffice usa só `realizada` e as datas.

## Tabelas utilizadas
`tarefas`, `contas`, `usuarios`, `projetos` (todas só leitura).
