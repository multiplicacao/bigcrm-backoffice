# Módulo: Planos

## Objetivo
Cadastrar e editar os planos contratáveis e seus limites. **CRUD real** com criar/editar em **modal** na própria listagem.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/planos/listar.js` | GET da página e endpoints JSON POST/PUT |
| `views/planos/listar.ejs` | Cards dos planos, modal e componente Alpine `planosTela()` |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/planos` | GET | Página com os cards (ordenados por valor) e o total de contas em cada plano |
| `/planos` | POST | Cria. Corpo JSON: `nome, descricao, valor, usuarios, clientes, projetos, espaco` → `201 { plano }` |
| `/planos/:id` | PUT | Edita, com o mesmo corpo → `{ plano }`. Plano inexistente → 404 |

## Funções

### `validar(body)`
- **Regras:** `nome` obrigatório (até 100 caracteres); `valor` numérico ≥ 0 (aceita vírgula); `usuarios`, `clientes`, `projetos` e `espaco` inteiros ≥ 0; `descricao` opcional.
- **Retorno:** `{ dados }` ou `{ erros: { campo: mensagem } }` → resposta `422 { erro, erros }`.

### `planosTela()` (inline na view)
- **Estado:** `planos`, `aberto`, `editandoId`, `form`, `erros`, `erroGeral`, `salvando`.
- **`abrir(p?)`:** abre o modal vazio ou preenchido com o plano.
- **`salvar()`:** `api()` POST ou PUT; mostra os erros abaixo de cada campo; com sucesso, atualiza o card sem recarregar, reordena e mostra um toast.

## Regras de negócio
- `espaco` é em **GB** (é o que o painel compara).
- Não há exclusão de plano (o BackOffice antigo também não tinha): contas apontam para ele.

## Tabelas utilizadas
`contas_planos` (lê e grava), `contas` (contagem por plano).
