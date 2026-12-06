// Administradores do BackOffice (CRUD real, criar/editar em MODAL). Senha gravada com bcrypt.
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../../config/db');

const router = express.Router();
const CAMPOS = 'id, nome, email, celular, data_cadastro';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function validar(body, id) {
  const erros = {};
  const nome = String(body.nome || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const celular = String(body.celular || '').trim();
  const senha = String(body.senha || '');

  if (!nome) erros.nome = 'Informe o nome.';
  if (!EMAIL_RE.test(email)) erros.email = 'Informe um email válido.';
  if (!id && !senha) erros.senha = 'Informe a senha.';
  if (senha && senha.length < 8) erros.senha = 'Mínimo de 8 caracteres.';

  if (!erros.email) {
    const [dup] = await pool.query(
      'SELECT id FROM administradores WHERE LOWER(email) = ? AND id <> ? LIMIT 1',
      [email, id || 0]
    );
    if (dup.length) erros.email = 'Já existe um administrador com este email.';
  }

  if (Object.keys(erros).length) return { erros };
  return { dados: { nome, email, celular: celular || null, senha } };
}

router.get('/administradores', async (req, res) => {
  const [administradores] = await pool.query(
    `SELECT a.id, a.nome, a.email, a.celular, a.data_cadastro,
            (SELECT MAX(x.data_cadastro) FROM administradores_acessos x WHERE x.administrador = a.id) AS ultimo_acesso
     FROM administradores a
     ORDER BY a.nome`
  );
  res.render('administradores/listar', { pagina: 'administradores', titulo: 'Administradores', administradores });
});

router.post('/administradores', async (req, res) => {
  const { dados, erros } = await validar(req.body, null);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });
  const hash = await bcrypt.hash(dados.senha, 10);
  const [r] = await pool.query(
    'INSERT INTO administradores (nome, email, celular, senha, data_cadastro) VALUES (?, ?, ?, ?, NOW())',
    [dados.nome, dados.email, dados.celular, hash]
  );
  const [[administrador]] = await pool.query(`SELECT ${CAMPOS} FROM administradores WHERE id = ?`, [r.insertId]);
  res.status(201).json({ administrador: { ...administrador, ultimo_acesso: null } });
});

router.put('/administradores/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [[existe]] = await pool.query('SELECT id FROM administradores WHERE id = ?', [id]);
  if (!existe) return res.status(404).json({ erro: 'Administrador não encontrado.' });

  const { dados, erros } = await validar(req.body, id);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  if (dados.senha) {
    const hash = await bcrypt.hash(dados.senha, 10);
    await pool.query('UPDATE administradores SET nome = ?, email = ?, celular = ?, senha = ? WHERE id = ?', [dados.nome, dados.email, dados.celular, hash, id]);
  } else {
    await pool.query('UPDATE administradores SET nome = ?, email = ?, celular = ? WHERE id = ?', [dados.nome, dados.email, dados.celular, id]);
  }

  // Mantém o nome/email do topo atualizados se o administrador editou a si mesmo.
  if (req.session.admin.id === id) req.session.admin = { id, nome: dados.nome, email: dados.email };

  const [[administrador]] = await pool.query(
    `SELECT ${CAMPOS}, (SELECT MAX(x.data_cadastro) FROM administradores_acessos x WHERE x.administrador = administradores.id) AS ultimo_acesso
     FROM administradores WHERE id = ?`,
    [id]
  );
  res.json({ administrador });
});

module.exports = router;
