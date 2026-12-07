# Módulo: Notícias e blog

## Objetivo
Consultar as notícias de todas as contas, publicadas no blog de um website e/ou na área do cliente. **Leitura**: as notícias são criadas e editadas no bigcrm-painel (Marketing → Notícias).

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/noticias/listar.js` | GET `/noticias`: filtros e paginação |
| `routes/noticias/detalhe.js` | GET `/noticias/:id`: notícia com conta, website, categoria e autor |
| `views/noticias/listar.ejs` | Filtros e tabela com miniatura da foto e badges de publicação |
| `views/noticias/detalhe.ejs` | Foto, subtítulo, texto (iframe `sandbox`) e painel de informações |

## Telas / rotas
_Ver também [mapa-de-navegacao.md](../mapa-de-navegacao.md)._

| Rota | Método | Descrição |
|---|---|---|
| `/noticias` | GET | Query: `q` (título ou subtítulo; número também busca o ID), `conta` (só contas com notícia), `website`, `canal` (`blog`, `areacliente`, `nenhum`), `pag`. 30 por página, mais recentes primeiro |
| `/noticias/:id` | GET | Detalhe. ID inexistente → 404 |

## Funções

### `GET /noticias`
- Junta `contas`, `websites` e `ferramenta_noticias_categorias` para os nomes.
- `canal`: `blog` → `publicar_blog = 1`; `areacliente` → `publicar_areacliente = 1`; `nenhum` → nenhum dos dois.

### `GET /noticias/:id`
- O texto (`noticia`, HTML sanitizado pelo painel) vai num `iframe srcdoc` com `sandbox=""`, estilo mínimo de leitura e `<base target="_blank">`. Nunca é inserido direto no HTML do BackOffice.
- Foto e links passam por `urlSegura` (só http/https).

## Regras de negócio
- Uma notícia pode estar no blog e na área do cliente ao mesmo tempo, ou em nenhum (rascunho).
- `website = NULL`: vale para todos os sites da conta.
- Os rótulos dos canais ficam em `config/rotulos.js` (`CANAIS_NOTICIA`).

## Tabelas utilizadas
`ferramenta_noticias`, `ferramenta_noticias_categorias`, `websites`, `contas`, `usuarios` (todas só leitura). Ver [banco-de-dados.md](../banco-de-dados.md).

## Dependências
Fotos servidas pelo storage do painel (`https://painel.bigcrm.app.br/storage/noticias/...`).
