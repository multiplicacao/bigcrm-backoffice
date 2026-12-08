// Mesmo fuso do bigcrm-painel: o mysql2 grava e lê DATETIME no fuso do processo.
process.env.TZ = 'America/Sao_Paulo';

require('dotenv').config();

const express = require('express');
const path = require('path');
const sessionMiddleware = require('./config/session');
const { attachAdmin, requireAdmin, querJson } = require('./middleware/auth');
const formato = require('./config/formato');
const { GRUPOS, grupoDe } = require('./config/menu');
const rotulos = require('./config/rotulos');
const { garantirTabelasVindi } = require('./config/vindiTabelas');

if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET não definido. Configure a variável de ambiente antes de iniciar.');
  process.exit(1);
}

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1); // atrás do proxy do Easy Panel (HTTPS): IP real e cookie seguro

// Helpers de formatação disponíveis em todas as views (data, moeda, JSON seguro para <script>).
Object.assign(app.locals, formato);
// Menu (sidebar, caminho do topo, faixa hero) e rótulos dos códigos do painel em todas as views.
Object.assign(app.locals, { menu: GRUPOS, grupoDe }, rotulos);

app.use((req, res, next) => {
  res.set({
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  next();
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '2mb' })); // 2mb: HTML dos modelos de página
app.use(sessionMiddleware);
app.use(attachAdmin);

// Páginas autenticadas não ficam em cache (voltar depois do logout não mostra dado).
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Públicas
app.use('/', require('./routes/login'));

// Tudo daqui para baixo exige administrador logado.
app.use(requireAdmin);
app.use('/', require('./routes/dashboard'));
app.use('/', require('./routes/contas/listar'));
app.use('/', require('./routes/contas/detalhe'));
app.use('/', require('./routes/usuarios/listar'));
app.use('/', require('./routes/clientes/listar'));
app.use('/', require('./routes/clientes/detalhe'));
app.use('/', require('./routes/projetos/listar'));
app.use('/', require('./routes/projetos/detalhe'));
app.use('/', require('./routes/tarefas/listar'));
app.use('/', require('./routes/planos/listar'));
app.use('/', require('./routes/pagamentos/listar'));
app.use('/', require('./routes/pagamentos/vindi'));
app.use('/', require('./routes/vindi/config'));
app.use('/', require('./routes/websites/listar'));
app.use('/', require('./routes/websites/detalhe'));
app.use('/', require('./routes/noticias/listar'));
app.use('/', require('./routes/noticias/detalhe'));
app.use('/', require('./routes/paginas-modelos/listar'));
app.use('/', require('./routes/administradores/listar'));
app.use('/', require('./routes/sac/listar'));
app.use('/', require('./routes/sac/situacoes')); // antes de sac/detalhe (/sac/:id)
app.use('/', require('./routes/sac/detalhe'));
app.use('/', require('./routes/acessos/listar'));
app.use('/', require('./routes/sessoes/listar'));

app.use((req, res) => {
  if (querJson(req)) return res.status(404).json({ erro: 'Não encontrado' });
  res.status(404).render('erro/index', { pagina: '', titulo: 'Página não encontrada', mensagem: 'A página que você procurou não existe.' });
});

// Express 5 encaminha para cá os erros lançados em rotas async.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  if (querJson(req)) return res.status(500).json({ erro: 'Erro interno. Tente novamente.' });
  res.status(500).render('erro/index', { pagina: '', titulo: 'Erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
});

const PORT = process.env.PORT || 3000;
// Cria as tabelas da cobrança Vindi se ainda não existirem (idempotente; igual à migration do painel).
garantirTabelasVindi().catch((err) => console.error('Falha ao garantir as tabelas da Vindi:', err.message));

app.listen(PORT, () => console.log(`BigCRM BackOffice rodando em http://localhost:${PORT}`));
