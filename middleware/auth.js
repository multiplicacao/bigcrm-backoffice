// Pedido feito por fetch() (modais e ações inline): recebe 401 em JSON em vez de redirecionar.
function querJson(req) {
  return req.xhr || (req.get('accept') || '').includes('application/json') || req.is('application/json');
}

// Disponibiliza o administrador logado para as views (topo e sidebar).
function attachAdmin(req, res, next) {
  res.locals.admin = req.session.admin || null;
  next();
}

// Tudo registrado depois deste middleware em app.js exige login.
function requireAdmin(req, res, next) {
  if (req.session.admin) return next();
  if (querJson(req)) return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });
  return res.redirect('/login');
}

module.exports = { attachAdmin, requireAdmin, querJson };
