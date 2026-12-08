# Arquitetura

## Tecnologias

| Camada | Escolha |
|---|---|
| Servidor | Node.js ≥ 20, Express 5 (CommonJS) |
| Views | EJS puro com includes manuais |
| Interatividade | Alpine.js 3 (CDN), sem framework de SPA |
| CSS | Tailwind CSS 3 (build local, sem CDN) + `public/css/tokens.css` |
| Banco | MySQL 9.7 via `mysql2/promise` (pool único em `config/db.js`) |
| Sessão | `express-session` + `express-mysql-session` (tabela `backoffice_sessoes`) |
| Senhas | `bcryptjs` |
| Deploy | Docker (Dockerfile) no Easy Panel |

O banco é o **mesmo do bigcrm-painel**. O BackOffice não tem migrations próprias: ele lê e grava tabelas que já existem (ver [banco-de-dados.md](banco-de-dados.md)). A única tabela que ele cria é a de sessões (`backoffice_sessoes`), criada automaticamente pelo `express-mysql-session`.

## Estrutura de pastas

```
bigcrm-backoffice/
├── app.js                    # configura o Express e registra cada router individualmente
├── config/
│   ├── db.js                 # pool MySQL único
│   ├── session.js            # sessão em MySQL, cookie bigcrm_bo_sid (8h)
│   ├── formato.js            # data, dataHora, moeda, jsonSeguro, urlSegura, tamanho (app.locals das views)
│   ├── menu.js               # grupos e itens da sidebar, grupoDe(slug) (app.locals)
│   ├── rotulos.js            # rótulos dos códigos do painel: perfis, status de usuário/cliente/projeto/website, canais da notícia, situação da tarefa (app.locals)
│   └── sac.js                # situações dos chamados: carregarSituacoes() a partir da tabela + regras fixas
├── middleware/
│   └── auth.js               # attachAdmin, requireAdmin, querJson
├── routes/                   # um express.Router() por arquivo, sem index central
│   ├── login.js
│   ├── dashboard.js
│   ├── contas/{listar,detalhe}.js
│   ├── usuarios/listar.js
│   ├── clientes/{listar,detalhe}.js
│   ├── projetos/{listar,detalhe}.js
│   ├── tarefas/listar.js
│   ├── planos/listar.js
│   ├── pagamentos/{listar,vindi}.js
│   ├── vindi/config.js
│   ├── websites/{listar,detalhe}.js
│   ├── noticias/{listar,detalhe}.js
│   ├── paginas-modelos/listar.js
│   ├── administradores/listar.js
│   ├── sac/{listar,situacoes,detalhe}.js
│   ├── acessos/listar.js
│   └── sessoes/listar.js
├── views/
│   ├── partials/             # só o que é usado por mais de um módulo
│   │   ├── header.ejs        # abre html/head, CSS, Alpine, sidebar e topo (caminho, tema, usuário, sair), no visual do painel
│   │   ├── sidebar.ejs       # sidebar navy por grupos (config/menu.js), item ativo por paginaAtual === '<slug>'
│   │   ├── page-header.ejs   # faixa hero navy: grupo/breadcrumb, título, subtítulo, voltar, ações
│   │   ├── footer.ejs        # fecha o layout e renderiza os toasts
│   │   ├── icone.ejs         # ícones SVG (traços do Lucide)
│   │   ├── estado-vazio.ejs
│   │   └── paginacao.ejs
│   └── <modulo>/<view>.ejs   # modais ficam dentro da view da listagem do módulo
├── public/                   # express.static('public'), sem prefixo de URL
│   ├── css/tokens.css        # variáveis de tema (escrito à mão)
│   ├── css/style.css         # GERADO pelo Tailwind — não editar, não commitar
│   ├── js/app.js             # api() (fetch JSON), fmt, store de toast — compartilhado
│   ├── js/fluxo-leads.js     # animação do fundo do login (copiada do bigcrm-painel)
│   ├── img/login-hero.webp   # foto do fundo do login (a mesma do painel)
│   └── favicon.svg
├── src/input.css             # @tailwind + componentes (.btn, .input, .card, .badge, .modal-*) + efeitos do painel (hero, sidebar, scrollbar)
├── tailwind.config.js
├── Dockerfile / .dockerignore
└── docs/                     # esta documentação (fora do deploy)
```

## Convenções de rota

- Cada arquivo de `routes/` exporta um `express.Router()` e é registrado **individualmente** em `app.js` com `app.use('/', require(...))`.
- **CRUD real** → `listar.js` (GET com filtros na query e WHERE dinâmico), `cadastrar.js` (só se o cadastro for rota própria) e `detalhe.js` (GET/POST de edição).
- **Criar/editar em modal** → endpoints JSON dentro do próprio `listar.js` (`POST /x`, `PUT /x/:id`, `DELETE /x/:id`), chamados por `fetch()`.
- **Não-CRUD** → um arquivo por ação real (`dashboard.js`, `pagamentos/listar.js`).
- Rotas específicas antes das genéricas com `:id` (ex.: `/sac/:id/responder` antes de `/sac/:id`).
- SQL direto na rota com `pool.query` parametrizado (`?`), sem ORM nem repositório.
- Página: `res.render('<modulo>/<view>', { ..., pagina, titulo })`. Endpoint de modal ou ação: `res.json(...)`.
- Erros de validação dos endpoints JSON: `422 { erro, erros: { campo: mensagem } }`, exibidos dentro do modal, campo a campo.

## Fluxo de uma requisição (`app.js`)

1. Headers de segurança (`X-Frame-Options: DENY`, `nosniff`, `noindex`).
2. `express.static('public')`.
3. Leitura do corpo (`urlencoded` e `json` até 2 MB, por causa do HTML dos modelos).
4. Sessão → `attachAdmin` (coloca `admin` em `res.locals`) → `Cache-Control: no-store`.
5. Rotas públicas: `routes/login.js`.
6. `requireAdmin`: sem sessão, GET vai para `/login` e pedido JSON recebe `401`.
7. Rotas protegidas, uma por linha.
8. 404 (página ou JSON) e tratador de erro (Express 5 captura erros de rotas `async`): loga e responde 500.

## Autenticação

- Tabela `administradores` (independente dos `usuarios` do painel).
- Senhas novas e trocadas são gravadas com **bcrypt**. Senhas antigas em texto puro (herança do Lovable) são aceitas e **convertidas para bcrypt no primeiro login bem-sucedido**.
- Login regenera a sessão (evita fixação de sessão) e registra o acesso em `administradores_acessos` com o IP real (`trust proxy`).
- Limite de 10 tentativas erradas por IP a cada 15 min, guardado na memória do processo (zera ao reiniciar).
- Sessão de 8h, cookie `httpOnly`, `sameSite=lax` e `secure` automático em HTTPS.

## Deploy (Easy Panel)

- O Easy Panel builda a imagem pelo `Dockerfile` (`node:lts-alpine`): `npm ci` → copia o código → build do Tailwind → `npm prune --omit=dev` → `node app.js` como usuário `node`.
- `public/css/style.css` é gerado **dentro da imagem**; nunca é commitado.
- `.dockerignore` exclui `node_modules`, `.env*`, `.git`, `docs/` e `CLAUDE.md`.
- Sem pasta `uploads/`: o BackOffice não recebe arquivos.
- Serviço no Easy Panel: projeto `server`, serviço `bigcrm-backoffice`.
- Domínio de produção: **`backoffice.bigcrm.app.br`** (DNS direto para o VPS `217.216.54.2`, sem proxy da Cloudflare), na aba Domínios do serviço com HTTPS e destino `http://server_bigcrm-backoffice:3000/`. Todo domínio do serviço (inclusive o `*.easypanel.host`) precisa apontar para a porta **3000**: na 80 dá 502.
- Se o site mostrar o "Not Found" do Easy Panel (com links Website/Documentation/Discord) e certificado inválido, o Traefik não tem rota para aquele host: confira se o domínio cadastrado é exatamente o acessado.

## Variáveis de ambiente

| Variável | Descrição | Obrigatória |
|---|---|---|
| `PORT` | Porta HTTP (injetada pelo Easy Panel; padrão 3000) | não |
| `DB_HOST` | Host do MySQL. No Easy Panel: `server_bigcrm-database`. Local: `217.216.54.2` (não use o hostname, que passa pela Cloudflare) | sim |
| `DB_PORT` | Porta do MySQL. No Easy Panel: `3306` (interna). Local: `3313` (externa) | não |
| `DB_USER` | Usuário do MySQL | sim |
| `DB_PASS` | Senha do MySQL | sim |
| `DB_NAME` | Banco (o mesmo do bigcrm-painel) | sim |
| `SESSION_SECRET` | Segredo da sessão; sem ele o app não sobe | sim |
| `VINDI_SECRETS_KEY` | 64 caracteres hex. Cifra os tokens da Vindi gravados em `/vindi`. **Tem de ser igual à do bigcrm-painel**, que os decifra para cobrar | para usar `/vindi` |
| `VINDI_WEBHOOK_URL` | URL pública do webhook do painel (`https://<painel>/vindi/webhook`); só serve para `/vindi` mostrar a URL completa com o segredo | não |

### Cobrança Vindi
A cobrança acontece no bigcrm-painel (`/pagamento`); o BackOffice só a configura e acompanha. Na subida, `config/vindiTabelas.js` cria (se faltarem) as tabelas `vindi_config`, `vindi_assinaturas` e `vindi_cobrancas` com o mesmo DDL de `bigcrm-painel/migrations/20261208_vindi.sql` (cópia em `migrations/`; idempotente, então quem subir primeiro cria e o outro não altera nada). Isso permite cadastrar a Vindi aqui antes do deploy do painel. Se o DDL mudar, atualize **as duas** cópias.
