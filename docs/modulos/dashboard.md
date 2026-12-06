# Módulo: Dashboard

## Objetivo
Visão geral do Big CRM. **Leitura**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/dashboard.js` | GET `/` (redireciona) e GET `/dashboard` |
| `views/dashboard/index.ejs` | Cards de totais e tabela de contas recentes |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/` | GET | Redireciona para `/dashboard` |
| `/dashboard` | GET | Totais e as 10 contas mais recentes |

## Funções

### `GET /dashboard`
- **Consulta:** uma query com subconsultas de contagem: contas, usuários (exceto `status = -1`), projetos, tarefas e chamados abertos (`situacao` nula ou diferente de 2). Depois, as 10 últimas contas com o nome do plano (`LEFT JOIN contas_planos`).
- **Render:** `dashboard/index` com `{ totais, recentes }`.

## Regras de negócio
- O card "Contas" leva para `/contas`; o card "Chamados abertos" leva para `/sac?situacao=0`.
- O nome do plano vem de `contas_planos` (o BackOffice antigo tinha Free/Prata/Ouro fixos no código).

## Tabelas utilizadas
`contas`, `contas_planos`, `usuarios`, `projetos`, `tarefas`, `sac_chamados`.
