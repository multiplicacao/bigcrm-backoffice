# Módulo: Projetos

## Objetivo
Consultar os projetos de todas as contas e o andamento das tarefas de cada um. **Leitura**: projetos são criados e editados no bigcrm-painel.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/projetos/listar.js` | GET `/projetos`: filtros, paginação e contagem de tarefas por projeto |
| `routes/projetos/detalhe.js` | GET `/projetos/:id`: dados do projeto e as tarefas dele |
| `views/projetos/listar.ejs` | Filtros e tabela com barra de progresso (tarefas concluídas / total) |
| `views/projetos/detalhe.ejs` | Informações, totais (tarefas, concluídas, atrasadas) e tabela de tarefas |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/projetos` | GET | Query: `q` (nome; número também busca o ID), `conta`, `status` (`0`–`3`), `pag`. 50 por página, mais recentes primeiro |
| `/projetos/:id` | GET | Detalhe. ID inexistente → 404. Botão "Ver em Tarefas" abre `/tarefas?projeto=<id>` |

## Funções

### `GET /projetos`
- Junta `contas` e `clientes` para os nomes; subconsultas contam tarefas totais e concluídas (`realizada = 1`).

### `GET /projetos/:id`
- Projeto com conta e cliente; até 100 tarefas, pendentes primeiro, com responsável e horas planejadas/realizadas.

## Regras de negócio
- `projetos.status` (mesmos rótulos do painel): `0` Cancelado, `1` Não iniciado, `2` Em andamento, `3` Concluído. Valor desconhecido aparece como "Não iniciado", como no painel.
- `acesso = 1` indica que o projeto tem acompanhamento público liberado no painel.
- Situação da tarefa: ver [tarefas.md](tarefas.md).

## Tabelas utilizadas
`projetos`, `contas`, `clientes`, `tarefas`, `usuarios` (todas só leitura).
