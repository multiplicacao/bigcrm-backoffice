# Módulo: SAC

## Objetivo
Atender os chamados que as contas abrem no bigcrm-painel (menu Suporte) e manter o cadastro das **situações** dos chamados.
- Chamados: **leitura** (lista) + **ações pontuais** no detalhe (responder e mudar a situação). O BackOffice não abre chamados.
- Situações: **CRUD real**, criar/editar/excluir em modal.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/sac/listar.js` | GET `/sac`: totais, filtros e paginação |
| `routes/sac/situacoes.js` | GET/POST `/sac/situacoes`, PUT/DELETE `/sac/situacoes/:id` |
| `routes/sac/detalhe.js` | GET `/sac/:id`, POST `/sac/:id/responder`, POST `/sac/:id/situacao` |
| `config/sac.js` | `carregarSituacoes()`, `situacao(lista, valor)` e as constantes `ABERTO`, `FECHADO`, `PROTEGIDAS`, `PADRAO` |
| `views/sac/listar.ejs` | Cards de totais (clicáveis, filtram), filtros e tabela |
| `views/sac/situacoes.ejs` | Tabela de situações, modal de criar/renomear e confirmação de exclusão; componente `situacoesTela()` |
| `views/sac/detalhe.ejs` | Descrição, conversa, caixa de resposta, informações e situação; componente `chamadoTela()` |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/sac` | GET | Query: `q` (ID, assunto ou nome da conta), `situacao` (qualquer código cadastrado), `pag` |
| `/sac/situacoes` | GET | Página do cadastro de situações |
| `/sac/situacoes` | POST | JSON `{ nome }` → `201 { situacoes }` (lista completa atualizada) |
| `/sac/situacoes/:id` | PUT | JSON `{ nome }` → `{ situacoes }`. `0` → `422`; inexistente → `404` |
| `/sac/situacoes/:id` | DELETE | → `{ situacoes }`. `0`, `1`, `2` ou situação em uso → `409` |
| `/sac/:id/responder` | POST | JSON `{ descricao }` → `201 { interacao }`. Chamado fechado → `409` |
| `/sac/:id/situacao` | POST | JSON `{ situacao }` (código cadastrado) → `{ situacao: { id, nome, badge } }` |
| `/sac/:id` | GET | Página do chamado |

Ordem em `app.js`: `sac/listar` → `sac/situacoes` → `sac/detalhe`, para `/sac/situacoes` vir antes da genérica `/sac/:id`. Dentro de `detalhe.js`, `/responder` e `/situacao` vêm antes de `/sac/:id`.

## Situações: regras fixas
| Código | Nome padrão | Na tabela? | Pode renomear | Pode excluir |
|---|---|---|---|---|
| `0` / `NULL` | Aberto | Não (o `id` da tabela é AUTO_INCREMENT e nunca vale 0) | Não | Não |
| `1` | Em andamento | Só depois de renomeada | Sim | Não |
| `2` | Fechado | Só depois de renomeada | Sim | Não |
| `3`+ | definido no cadastro | Sim | Sim | Sim, se nenhum chamado estiver nela |

- O painel abre o chamado sem situação (Aberto) e grava `2` quando o cliente finaliza com nota. Por isso `2` significa "fechado" em todo o sistema e chamado em `2` não recebe resposta.
- Badges: `0` warning, `1` info, `2` success, demais muted.

## Funções

### `carregarSituacoes()` (`config/sac.js`)
- Lê `sac_chamados_situacoes` e monta a lista ordenada por código: Aberto fixo, mais `1` e `2` com o nome padrão quando ainda não estão gravadas, mais as linhas da tabela. Cada item: `{ id, nome, badge, fixa?, protegida?, gravada }`.
- Usada pela lista, pelo detalhe e pelo cadastro (sempre lida do banco, sem cache: a tabela é pequena).

### `situacao(lista, valor)` (`config/sac.js`)
- `NULL` → código 0. Código fora da lista aparece como "Situação N" (badge muted).

### `POST /sac/situacoes`
- Nome obrigatório, até 60 caracteres, sem repetir (sem diferenciar maiúsculas).
- O código é `max(id) + 1`, nunca menor que 3, gravado explicitamente: com a tabela vazia o AUTO_INCREMENT entregaria 1, que é reservado.

### `PUT /sac/situacoes/:id`
- `INSERT … ON DUPLICATE KEY UPDATE nome`: renomear `1` ou `2` grava a linha com o código fixo na primeira vez.

### `DELETE /sac/situacoes/:id`
- Bloqueia `0`, `1`, `2` e situação com chamados (`409` com a quantidade).

### `GET /sac` (`listar.js`)
- Totais gerais (total, abertos, códigos 1 e 2) num único `SELECT` com `SUM`; os cards usam os nomes cadastrados.
- O filtro `situacao=0` inclui `NULL`.

### `buscarChamado(id)` (`detalhe.js`)
- Chamado com o nome da conta e o nome/email do usuário. Retorna `null` quando não existe.

### `POST /sac/:id/responder`
- Grava em `sac_chamados_interacoes` com `administrador = req.session.admin.id` e devolve a interação com o nome do administrador.

### `POST /sac/:id/situacao`
- Valida o código contra `carregarSituacoes()` e faz `UPDATE sac_chamados SET situacao`.

### `chamadoTela()` / `situacoesTela()` (inline nas views)
- `responder()`, `mudarSituacao()`: atualizam a conversa e o badge sem recarregar; com o chamado em `2`, a caixa de resposta some.
- `salvar()`, `excluir()`: recebem a lista completa do servidor e substituem a tabela; erros no campo ou em toast.

## Regras de negócio
- Mensagens com `administrador` preenchido aparecem à direita (suporte); as `NULL` à esquerda (cliente).
- A `nota` (1 a 5) é dada pelo cliente no painel ao finalizar; o BackOffice só a exibe.

## Tabelas utilizadas
`sac_chamados` (lê; grava `situacao`), `sac_chamados_interacoes` (lê e insere), `sac_chamados_situacoes` (lê, insere, atualiza e exclui), `contas`, `usuarios`, `administradores`.
