# Módulo: Login

## Objetivo
Autenticar os administradores do BackOffice e encerrar a sessão. **Ação pontual**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/login.js` | GET/POST `/login`, POST `/logout`, limite de tentativas, conferência de senha |
| `views/login/index.ejs` | Página de login (sem sidebar), no visual do login do bigcrm-painel |
| `public/js/fluxo-leads.js` | Animação do fundo (partículas convergindo para o card), copiada do painel |
| `public/img/login-hero.webp` | Foto do fundo (a mesma da landing e do login do painel) |
| `middleware/auth.js` | `attachAdmin`, `requireAdmin`, `querJson` |
| `config/session.js` | Sessão em MySQL (`backoffice_sessoes`), cookie `bigcrm_bo_sid`, 8h |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/login` | GET | Mostra o formulário. Quem já está logado vai para `/dashboard` |
| `/login` | POST | Autentica (`email`, `senha`). Sucesso → `/dashboard`; erro → mesma página com mensagem (401/400/429) |
| `/logout` | POST | Destrói a sessão, apaga o cookie e volta para `/login` |

## Funções

### `bloqueado(ip)` / `registrarErro(ip)`
- **Arquivo:** `routes/login.js`
- **Descrição:** limite de **10 tentativas erradas por IP em 15 minutos**, num `Map` em memória. Acertar a senha zera o contador.
- **Retorno:** `bloqueado` → `true` quando o IP passou do limite (responde 429).

### `conferirSenha(admin, senha)`
- **Arquivo:** `routes/login.js`
- **Descrição:** se `administradores.senha` é hash bcrypt, usa `bcrypt.compare`. Se é texto puro (legado do Lovable), compara em tempo constante e, quando acerta, **regrava a senha como bcrypt**.
- **Retorno:** `Promise<boolean>`.

### `attachAdmin(req, res, next)`
- **Arquivo:** `middleware/auth.js`
- **Descrição:** expõe `req.session.admin` como `res.locals.admin` para as views.

### `requireAdmin(req, res, next)`
- **Arquivo:** `middleware/auth.js`
- **Descrição:** barreira das rotas protegidas. Sem sessão: pedido JSON recebe `401 { erro }`, os demais vão para `/login`.

### `querJson(req)`
- **Arquivo:** `middleware/auth.js`
- **Descrição:** `true` quando o pedido veio de `fetch` (Accept/Content-Type JSON ou XHR). Usado no 401, no 404 e no 500.

## Regras de negócio
- Email comparado sem diferenciar maiúsculas.
- Cada login bem-sucedido insere uma linha em `administradores_acessos` com o IP real (`trust proxy`).
- A sessão é regenerada no login (evita fixação de sessão). Guarda `admin: { id, nome, email }` e, para a tela [Sessões ativas](sessoes.md), `ip`, `navegador` (user-agent, até 300 caracteres) e `inicio` (ISO).
- Não há "esqueci minha senha": outro administrador redefine a senha em Administradores (o card avisa isso).

## Visual
Mesma tela do bigcrm-painel: foto com efeito Ken Burns, véus navy/teal, auroras, grade de pontos, canvas do fluxo de leads (`iniciarFluxoLeads({ ..., cor: 'hsl(var(--mint))' })`), coluna institucional com ticker de eventos e card com borda viva girando. As cores vêm dos tokens (no painel eram hex). O card fica sempre claro: a tela de login não aplica o tema escuro salvo. Animações respeitam `prefers-reduced-motion`.

## Tabelas utilizadas
`administradores` (lê e atualiza a senha legada), `administradores_acessos` (insere), `backoffice_sessoes`.
