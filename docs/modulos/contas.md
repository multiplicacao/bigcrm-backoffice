# Módulo: Contas

## Objetivo
Consultar as empresas clientes do Big CRM e alterar o plano e o status de cada uma. **CRUD real sem criação**: as contas nascem no cadastro do bigcrm-painel. A edição é em **rota própria** (`/contas/:id`).

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/contas/listar.js` | GET `/contas` com filtros e paginação |
| `routes/contas/detalhe.js` | GET `/contas/:id` e POST `/contas/:id` (edição) |
| `views/contas/listar.ejs` | Filtros e tabela |
| `views/contas/detalhe.ejs` | Dados, formulário de plano/status, totais, usuários, projetos e clientes |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/contas` | GET | Lista. Query: `q` (nome ou ID), `plano` (id), `status` (`ativo`/`inativo`), `pag` |
| `/contas/:id` | GET | Detalhe. `?salvo=1` mostra a mensagem de sucesso |
| `/contas/:id` | POST | Salva `plano` e `status` (form urlencoded) |

## Funções

### `GET /contas` (`listar.js`)
- **WHERE dinâmico:** `q` numérico busca `id = q OR nome LIKE %q%`; texto busca só o nome. `status=inativo` inclui `NULL` e qualquer valor diferente de `'ativo'`.
- **Paginação:** 50 por página (`POR_PAGINA`), com o total para o partial `paginacao.ejs`.
- **Render:** `contas/listar` com `{ contas, planos, filtros, paginacao }`.

### `carregar(id)` (`detalhe.js`)
- **Descrição:** carrega a conta com o nome do plano e, em paralelo, usuários (exceto excluídos, `status = -1`), até 50 projetos, até 50 clientes, os totais de projetos/clientes e a lista de planos.
- **Retorno:** `{ conta, usuarios, projetos, clientes, totais, planos }`, ou `null` quando a conta não existe (vira 404).

### `renderizar(res, dados, extra)` (`detalhe.js`)
- Renderiza `contas/detalhe` com `erro` e `salvo` por padrão.

### `POST /contas/:id` (`detalhe.js`)
- **Validação:** `plano` precisa existir em `contas_planos`; `status` precisa ser `ativo` ou `inativo`. Com erro, a página volta com a mensagem (400).
- **Grava:** `UPDATE contas SET plano, status`.
- **Resposta:** redireciona para `/contas/:id?salvo=1`.

## Regras de negócio
- O BackOffice não cria nem exclui contas.
- Listas de projetos e clientes limitadas a 50 itens, com "Mostrando X de Y" quando há mais.

## Tabelas utilizadas
`contas` (lê; grava `plano` e `status`), `contas_planos`, `usuarios`, `projetos`, `clientes`.

## Ligações com outras telas
O detalhe da conta leva às telas dos dados dela: "Gerenciar usuários" (`/usuarios?conta=<id>&status=todos`), cada projeto (`/projetos/:id`) e cada cliente (`/clientes/:id`), e "Ver todos" para as listas filtradas pela conta. Perfil, status de usuário e status de projeto/cliente usam os rótulos de `config/rotulos.js`.
