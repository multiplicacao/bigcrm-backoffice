# bigcrm-backoffice

BackOffice do Big CRM (Node.js + Express 5 + EJS + Alpine.js + Tailwind 3, CommonJS). Usa o **mesmo banco MySQL do bigcrm-painel**. Substitui o BackOffice antigo do Lovable (`C:\Node\bigcrm-back`). Visão geral em [docs/README.md](docs/README.md).

## Documentação obrigatória

A documentação fica em [docs/](docs/). **Sempre que algo for criado, alterado ou removido, a documentação é atualizada na mesma tarefa**, antes de considerá-la concluída:

- **Novo módulo** → `docs/modulos/<modulo>.md` (a partir de `docs/modulos/_modelo.md`) + linha na tabela de `docs/README.md` + linha no inventário de `docs/mapa-de-navegacao.md`.
- **Nova função / endpoint / regra de negócio** → arquivo do módulo (rota, parâmetros, retorno, validação, erros, regras).
- **Nova tela, rota ou item de menu** → `docs/mapa-de-navegacao.md` (inventário, tabela de rotas, menu, diagrama).
- **Tabela, campo ou uso novo do banco** → `docs/banco-de-dados.md` (tabela, diagrama ER, "Tabelas usadas", histórico) **e** `docs/banco-de-dados.html` (objeto `TABELAS` no `<script>`; fluxogramas se o caminho dos dados mudar).
- **Token visual, componente ou efeito novo** → `docs/design-system.md`.
- **Mudança de stack, integração, deploy ou variável de ambiente** → `docs/arquitetura.md` e `.env.example`.

Itens removidos também saem da documentação.

## Antes de escrever qualquer rota ou view

Planejar a tela no inventário (`docs/mapa-de-navegacao.md`) e classificar como:
- **CRUD real** (lista uma entidade e cria/edita no banco) → só esta recebe o trio listar/cadastrar/detalhe.
- **Leitura/dashboard** (dado agregado, gráfico ou detalhe sem formulário de escrita).
- **Ação pontual** (dispara uma operação sem estado de listagem).

As que não são CRUD seguem "um arquivo por AÇÃO" (`dashboard.js`, `relatorio.js`, `exportar.js`), sem trio forçado. Para cada criar/editar, decidir e registrar no inventário se é **rota própria** (`/x/novo`) ou **modal** sobre a listagem.

## Pasta `routes/`

- Cada arquivo é um `express.Router()` isolado, registrado individualmente em `app.js` (sem index central).
- CRUD real: `listar.js` (GET com filtros de query e WHERE dinâmico), `cadastrar.js` (GET do form + POST, só se o cadastro for rota própria), `detalhe.js` (GET/POST de edição).
- Criar/editar em modal → endpoints JSON no próprio `listar.js` (`POST /x`, `PUT /x/:id`), chamados por `fetch()`.
- Rotas específicas antes das genéricas com `:id`.
- SQL direto na rota via `pool.query` parametrizado, sem ORM/repositório.
- Página: `res.render('<modulo>/<view>', { ..., pagina, titulo })`. Modal/ação: `res.json(...)`; erro de validação → `422 { erro, erros: { campo: msg } }`.
- Rotas protegidas depois de `app.use(requireAdmin)` em `app.js`. Express 5 já encaminha erros de rotas `async` ao tratador: não é preciso try/catch só para responder 500.

## Modais de cadastro/edição

Modal na própria view da listagem (Alpine `x-data` com o componente definido em `<script>` inline no fim da view), HTML do form na view ou num partial **da pasta do módulo**, nunca em `cadastrar.ejs`/`detalhe.ejs` separados nem em `views/partials/`. Submit com `api()` (`public/js/app.js`), atualizando a lista sem reload. Erro de validação inline no modal (por campo) ou toast (`Alpine.store('toast')`), nunca flash de página. Casca visual: classes `.modal-overlay`, `.modal-painel`, `.modal-cabecalho`, `.modal-corpo`, `.modal-rodape` e as transições padrão de `docs/design-system.md`.

## Pasta `views/`

EJS puro com includes manuais: `partials/header` → `partials/page-header` → conteúdo → `partials/footer`. `views/partials/` só guarda o que é usado por mais de um módulo. Item ativo do menu: `paginaAtual === '<slug>'` (`sidebar.ejs`). Variáveis opcionais: `typeof x !== 'undefined'`. JS específico de uma tela fica inline no fim da view; só vai para `public/js/` se for reaproveitado. Dados para `<script>`: sempre `<%- jsonSeguro(x) %>`.

## Consistência visual

Tokens definidos uma vez em `public/css/tokens.css` (light/dark) e `tailwind.config.js` (`hsl(var(--x))`). Toda tela usa esses tokens e as classes de componente de `src/input.css` (`.btn*`, `.input`, `.card*`, `.badge-*`, `.tabela`). Proibido hex solto ou cor/raio/sombra "parecida" nas views; o que faltar vira token novo, documentado em `docs/design-system.md`. Efeitos: modal, toast e gaveta com Alpine `x-transition`; estado vazio estático (`partials/estado-vazio.ejs`); sem `tailwindcss-animate`.

## Pasta `public/`

Servida por `express.static('public')`, sem prefixo. Tailwind sem CDN: `npm run build:css` (`--minify`) / `npm run watch:css`. `public/css/style.css` é **gerado**: nunca editar nem commitar; overrides vão em `src/input.css`. Sem pasta `uploads/` enquanto não houver upload.

## Deploy

Easy Panel pelo `Dockerfile` (`node:lts-alpine`, `npm ci`, build do Tailwind na imagem, `CMD ["node", "app.js"]`, porta `process.env.PORT || 3000`). As variáveis ficam no Easy Panel, sem `.env` na imagem. O `.dockerignore` exclui `node_modules`, `.env*`, `.git` e **`docs/`**: a documentação vai para o git, mas não para o servidor web. Qualquer outra forma de deploy criada no futuro também precisa excluir `docs/`.

## Banco

Mesmo MySQL do bigcrm-painel: **não alterar a estrutura de tabelas compartilhadas** sem combinar, porque o painel depende delas. Fuso `America/Sao_Paulo` (`app.js`). Senhas de `administradores` em bcrypt (as legadas em texto puro são convertidas no login).
