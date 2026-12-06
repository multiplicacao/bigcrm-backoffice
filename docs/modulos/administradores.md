# Módulo: Administradores

## Objetivo
Gerenciar quem acessa o BackOffice. **CRUD real** com criar/editar em **modal**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/administradores/listar.js` | GET da página e endpoints JSON POST/PUT |
| `views/administradores/listar.ejs` | Tabela, modal e componente `administradoresTela()` |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/administradores` | GET | Página, com a data do último acesso de cada administrador |
| `/administradores` | POST | Cria. JSON: `nome, email, celular, senha` → `201 { administrador }` |
| `/administradores/:id` | PUT | Edita. `senha` em branco mantém a atual → `{ administrador }` |

## Funções

### `validar(body, id)`
- `nome` obrigatório; `email` válido e **único** (sem diferenciar maiúsculas, ignorando o próprio registro na edição); `senha` obrigatória na criação e com no mínimo 8 caracteres quando informada.
- **Retorno:** `{ dados }` ou `{ erros }` → `422`.

### `POST` / `PUT`
- Senha gravada com `bcrypt.hash(senha, 10)`. A senha nunca volta nas respostas.
- Quem edita a si mesmo tem nome e email atualizados também na sessão (topo da página).

### `administradoresTela()` (inline na view)
- Igual ao padrão dos modais: `abrir`, `fechar`, `salvar`, erros por campo e toast. Marca a linha "você".

## Regras de negócio
- Sem exclusão nem desativação (igual ao BackOffice antigo; a tabela não tem coluna de status).

## Tabelas utilizadas
`administradores`, `administradores_acessos` (último acesso).
