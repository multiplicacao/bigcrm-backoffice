# Módulo: Usuários

## Objetivo
Consultar os usuários de todas as contas (as pessoas que entram no bigcrm-painel) e, quando a equipe precisar intervir, trocar o **perfil** ou o **status** de um usuário. **Leitura com ação pontual**: o painel cria, edita e exclui usuários; o BackOffice não cria nem exclui, não troca senha nem email.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/usuarios/listar.js` | GET `/usuarios` (filtros e paginação) e PUT `/usuarios/:id` (perfil e status, JSON) |
| `views/usuarios/listar.ejs` | Filtros, tabela renderizada pelo Alpine e modal de perfil/status; componente `usuariosTela()` |
| `config/rotulos.js` | `PERFIS`, `STATUS_USUARIO`, `perfil()`, `statusUsuario()` |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/usuarios` | GET | Query: `q` (nome, email ou ID), `conta`, `perfil` (`gestor`/`lider`/`vendedor`), `status` (`ativos` padrão, `excluidos`, `todos`), `pag`. 50 por página, ordem por nome |
| `/usuarios/:id` | PUT | JSON `{ perfil, status }` → `{ usuario }`. Validação → `422 { erro, erros }`; inexistente → `404` |

Acesso também pelo botão "Gerenciar usuários" no detalhe da conta (`/usuarios?conta=<id>&status=todos`).

## Funções

### `GET /usuarios`
- WHERE dinâmico com os filtros; busca numérica também procura pelo ID.
- Junta `contas` para mostrar o nome da conta; carrega a lista de contas para o filtro.
- Cada linha recebe `perfil_rotulo` e `status_rotulo` (`config/rotulos.js`).

### `PUT /usuarios/:id`
- **Parâmetros:** `perfil` — um de `PERFIS`; `status` — `1` (Ativo) ou `-1` (Excluído).
- **Regra:** a conta não pode ficar sem **gestor ativo**. Se o usuário é o único gestor ativo da conta e a alteração tira isso (outro perfil ou status `-1`), responde `422` com a mensagem no campo alterado.
- **Retorno:** o usuário atualizado, com os rótulos, para a lista trocar a linha sem recarregar.

### `usuariosTela()` (inline na view)
- `abrir(u)`: preenche o modal com o perfil e o status atuais.
- `salvar()`: `api('PUT /usuarios/:id')`; erro por campo dentro do modal; sucesso troca a linha e mostra toast.

## Regras de negócio
- `status = -1` é a exclusão lógica do painel: o usuário some das telas do painel e não entra mais, mas os dados ficam. Reativar = voltar para `1`.
- O painel guarda vínculos de líder com projetos em `usuarios_projetos`. Trocar o perfil no BackOffice **não** mexe nesses vínculos: um líder novo começa sem projetos liberados até o gestor configurar no painel.
- Senha, nome e email continuam só no painel (a senha lá é texto puro; o BackOffice não lida com ela).

## Tabelas utilizadas
`usuarios` (lê; grava `perfil` e `status`), `contas` (lê).
