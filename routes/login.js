const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const router = express.Router();

// Limite de tentativas por IP (memória do processo): 10 erros a cada 15 min.
const JANELA_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 10;
const tentativas = new Map();

function bloqueado(ip) {
  const t = tentativas.get(ip);
  if (!t) return false;
  if (Date.now() - t.inicio > JANELA_MS) {
    tentativas.delete(ip);
    return false;
  }
  return t.n >= MAX_TENTATIVAS;
}

function registrarErro(ip) {
  const t = tentativas.get(ip);
  if (!t || Date.now() - t.inicio > JANELA_MS) tentativas.set(ip, { n: 1, inicio: Date.now() });
  else t.n += 1;
}

// Senhas antigas (herdadas do BackOffice Lovable) estão em texto puro. Aceita as duas formas
// e, ao acertar uma senha em texto puro, regrava como hash bcrypt.
async function conferirSenha(admin, senha) {
  const salva = String(admin.senha || '');
  if (/^\$2[aby]\$/.test(salva)) return bcrypt.compare(senha, salva);
  const a = Buffer.from(salva);
  const b = Buffer.from(senha);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (ok) {
    const hash = await bcrypt.hash(senha, 10);
    await pool.query('UPDATE administradores SET senha = ? WHERE id = ?', [hash, admin.id]);
  }
  return ok;
}

router.get('/login', (req, res) => {
  if (req.session.admin) return res.redirect('/dashboard');
  res.render('login/index', { titulo: 'Entrar', erro: null, email: '' });
});

router.post('/login', async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const senha = String(req.body.senha || '');
  const render = (erro, status = 401) => res.status(status).render('login/index', { titulo: 'Entrar', erro, email });

  if (bloqueado(req.ip)) return render('Muitas tentativas. Aguarde alguns minutos e tente novamente.', 429);
  if (!email || !senha) return render('Informe email e senha.', 400);

  const [rows] = await pool.query(
    'SELECT id, nome, email, celular, senha FROM administradores WHERE LOWER(email) = ? LIMIT 1',
    [email]
  );
  const admin = rows[0];
  if (!admin || !(await conferirSenha(admin, senha))) {
    registrarErro(req.ip);
    return render('Email ou senha inválidos.');
  }

  tentativas.delete(req.ip);
  await pool.query(
    'INSERT INTO administradores_acessos (data_cadastro, administrador, ip) VALUES (NOW(), ?, ?)',
    [admin.id, req.ip]
  );

  // Nova sessão a cada login (evita fixação de sessão).
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.admin = { id: admin.id, nome: admin.nome, email: admin.email };
    // Metadados mostrados em /sessoes (sessões ativas).
    req.session.ip = req.ip;
    req.session.navegador = String(req.get('user-agent') || '').slice(0, 300);
    req.session.inicio = new Date().toISOString();
    req.session.save((err2) => (err2 ? next(err2) : res.redirect('/dashboard')));
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('bigcrm_bo_sid');
    res.redirect('/login');
  });
});

module.exports = router;
