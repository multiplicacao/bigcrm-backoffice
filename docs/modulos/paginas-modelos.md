# Módulo: Modelos de páginas

## Objetivo
Manter os modelos de landing page oferecidos no editor de páginas do bigcrm-painel. **CRUD real** com criar/editar/excluir em **modal**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/paginas-modelos/listar.js` | GET da página e endpoints JSON POST/PUT/DELETE |
| `views/paginas-modelos/listar.ejs` | Tabela com prévia, modal com abas, modal de confirmação e componente `modelosTela()` |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/paginas-modelos` | GET | Página (ordenada por categoria e nome) |
| `/paginas-modelos` | POST | Cria. JSON: `nome, categoria, descricao, html_conteudo` → `201 { modelo }` |
| `/paginas-modelos/:id` | PUT | Edita → `{ modelo }` |
| `/paginas-modelos/:id` | DELETE | Exclui → `{ ok: true }` |

## Funções

### `validar(body)`
- `nome` obrigatório (até 255 caracteres); `categoria` até 100; `descricao` e `html_conteudo` opcionais (vazio vira `NULL`).

### `modelosTela()` (inline na view)
- **Abas do modal:** Informações (nome, categoria com sugestões das categorias existentes, descrição), HTML (textarea monoespaçada) e Prévia (iframe `sandbox=""` com `srcdoc`, habilitada só quando há HTML).
- **`salvar()`:** POST/PUT. Se houver erro em nome ou categoria, volta para a aba Informações.
- **`pedirExclusao(m)` / `excluir()`:** modal de confirmação e depois DELETE; remove a linha sem recarregar.

## Regras de negócio
- A prévia roda em iframe com `sandbox` vazio: o HTML do modelo não executa scripts nem acessa o BackOffice.
- O corpo JSON aceita até 2 MB (`app.js`).
- `categoria` é o campo que o painel usa para agrupar os modelos (o BackOffice antigo não o editava).

## Tabelas utilizadas
`ferramenta_paginas_modelos`.
