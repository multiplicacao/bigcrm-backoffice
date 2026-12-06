# Módulo: Clientes das contas

## Objetivo
Consultar os clientes que cada empresa cadastrou no bigcrm-painel, para dar suporte sem precisar entrar na conta. **Leitura**: o BackOffice não cria, edita nem exclui clientes.

O nome no menu é "Clientes das contas" para não confundir com as **contas**, que são os clientes do Big CRM.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/clientes/listar.js` | GET `/clientes`: filtros e paginação |
| `routes/clientes/detalhe.js` | GET `/clientes/:id`: dados cadastrais, projetos e tarefas do cliente |
| `views/clientes/listar.ejs` | Filtros e tabela (linha clicável) |
| `views/clientes/detalhe.ejs` | Cards de status, empresa, endereço e contato; tabelas de projetos e tarefas |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/clientes` | GET | Query: `q` (nome, razão social, CNPJ, nome ou email do contato; número também busca o ID), `conta`, `status` (`1` ativo, `0` inativo), `pag`. 50 por página |
| `/clientes/:id` | GET | Detalhe. ID inexistente → 404 |

## Funções

### `GET /clientes`
- WHERE dinâmico; junta `contas` para o nome da conta. Mostra cidade/UF e o contato principal.

### `GET /clientes/:id`
- `SELECT cl.*` do cliente com o nome da conta.
- Até 50 projetos (`projetos.cliente = id`, mais recentes) e 50 tarefas (`tarefas.cliente = id`, por data planejada) com o nome do responsável.
- Status do projeto e situação da tarefa vêm de `config/rotulos.js`.

## Regras de negócio
- `clientes.status`: `1` Ativo, `0` Inativo (mesmos rótulos do painel).
- `lead_id` é a única FOREIGN KEY real entre estas tabelas (→ `crm_leads`); o BackOffice não a usa.

## Tabelas utilizadas
`clientes`, `contas`, `projetos`, `tarefas`, `usuarios` (todas só leitura).
