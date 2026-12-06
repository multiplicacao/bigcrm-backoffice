# Módulo: Acessos

## Objetivo
Auditar quem entrou no BackOffice, quando e de qual IP. **Leitura**. Os registros são gravados pelo login (ver [login.md](login.md)).

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/acessos/listar.js` | GET `/acessos`: resumo, filtros e paginação |
| `views/acessos/listar.ejs` | Cards de resumo, filtros e tabela |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/acessos` | GET | Query: `administrador` (id), `de` e `ate` (`AAAA-MM-DD`, inclusivos), `pag`. 50 por página, mais recentes primeiro |

## Funções

### `GET /acessos`
- Resumo geral (sem filtros): logins hoje, logins nos últimos 7 dias e IPs diferentes em 30 dias.
- `ate` inclui o dia inteiro (`< ate + 1 dia`). Datas fora do formato são ignoradas.
- Junta `administradores`; acesso de administrador que não existe mais aparece como "(removido)".

## Regras de negócio
- Uma linha por login bem-sucedido; tentativas erradas não são gravadas (ficam só no limite em memória do login).

## Tabelas utilizadas
`administradores_acessos` (lê), `administradores` (lê).
