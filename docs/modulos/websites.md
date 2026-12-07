# Módulo: Websites

## Objetivo
Consultar os websites de todas as contas: dados do site, páginas (com prévia do HTML), notícias ligadas e um resumo das visitas dos últimos 30 dias. **Leitura**: os sites são criados e editados no bigcrm-painel (Marketing → Websites).

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/websites/listar.js` | GET `/websites`: filtros, paginação e contagens (páginas, posts no blog, visitas de 30 dias) |
| `routes/websites/detalhe.js` | GET `/websites/:id` (página) e GET `/websites/:id/paginas/:paginaId` (JSON com o HTML para a prévia) |
| `views/websites/listar.ejs` | Filtros e tabela; domínio abre o site em outra aba, número de posts leva a `/noticias?website=` |
| `views/websites/detalhe.ejs` | Informações, totais de visitas, tabela de páginas, rankings (páginas mais vistas e origem), notícias do site e modal de prévia (Alpine `websiteTela()`) |

## Telas / rotas
_Ver também [mapa-de-navegacao.md](../mapa-de-navegacao.md)._

| Rota | Método | Descrição |
|---|---|---|
| `/websites` | GET | Query: `q` (nome, título ou domínio; número também busca o ID), `conta` (só contas com site), `status` (`1` ativo, `0` inativo), `pag`. 50 por página, mais recentes primeiro |
| `/websites/:id` | GET | Detalhe. ID inexistente → 404. Botão "Abrir site" quando o domínio é uma URL http/https |
| `/websites/:id/paginas/:paginaId` | GET | JSON `{ pagina: { id, nome, slug, conteudo } }`. Página de outro website ou inexistente → `404 { erro }` |

## Funções

### `GET /websites`
- Subconsultas por site: `websites_paginas` (total), `ferramenta_noticias` com `publicar_blog = 1` (posts no blog) e `websites_visitas` dos últimos 30 dias.
- Status: `1` ativo; o filtro "Inativo" pega qualquer outro valor (inclusive `NULL`), como o painel.

### `GET /websites/:id`
- Páginas sem o `conteudo` (só `LENGTH(conteudo)`, mostrado como tamanho), ordenadas por `ordem, id`.
- Visitas dos últimos 30 dias: total, visitantes únicos (`COALESCE(visitante, ip)`), sessões distintas e data da última visita.
- Rankings (top 10): `pagina_path` (vazio vira `/`) e `referer_dominio` (vazio vira "Acesso direto").
- Até 20 notícias ligadas ao site, mais recentes primeiro, com link para `/noticias?website=<id>`.

### `GET /websites/:id/paginas/:paginaId`
- Fica separado do GET da página porque o HTML pode ter vários MB (imagens em base64). A prévia abre num modal com `iframe srcdoc` e `sandbox=""` (sem scripts, origem isolada). Erro → toast.

### `urlSegura(valor)` e `tamanho(bytes)`
- **Arquivo:** `config/formato.js` (disponíveis em todas as views).
- `urlSegura`: devolve a URL normalizada só se for `http`/`https` (sem protocolo, assume `https://`); senão `''`. Usada no domínio dos sites e na foto das notícias.
- `tamanho`: bytes em B/KB/MB.

## Regras de negócio
- Só consulta: nenhuma escrita em `websites*`.
- O HTML das páginas é das contas: nunca é renderizado direto na página do BackOffice, só no iframe `sandbox`.

## Tabelas utilizadas
`websites`, `websites_paginas`, `websites_visitas`, `ferramenta_noticias`, `ferramenta_noticias_categorias`, `contas`, `usuarios` (todas só leitura). Ver [banco-de-dados.md](../banco-de-dados.md).

## Dependências
`websites_visitas` é alimentada pelo script de rastreamento instalado nos sites (fora deste repositório e do painel).
