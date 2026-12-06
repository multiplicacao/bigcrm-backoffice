// Acessos (leitura com filtros): histórico de logins do BackOffice (administradores_acessos).
// Uma linha é gravada em routes/login.js a cada login bem-sucedido.
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();
const POR_PAGINA = 50;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

router.get('/acessos', async (req, res) => {
  const administrador = parseInt(req.query.administrador, 10) || null;
  const de = DATA.test(req.query.de || '') ? req.query.de : '';
  const ate = DATA.test(req.query.ate || '') ? req.query.ate : '';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (administrador) { where.push('x.administrador = ?'); params.push(administrador); }
  if (de) { where.push('x.data_cadastro >= ?'); params.push(`${de} 00:00:00`); }
  if (ate) { where.push('x.data_cadastro < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(ate); }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM administradores_acessos x LEFT JOIN administradores a ON a.id = x.administrador';

  const [[[{ total }]], [acessos], [administradores], [[resumo]]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT x.id, x.data_cadastro, x.ip, x.administrador, a.nome AS administrador_nome, a.email AS administrador_email
       ${from} ${sqlWhere}
       ORDER BY x.data_cadastro DESC, x.id DESC
       LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT id, nome FROM administradores ORDER BY nome'),
    pool.query(
      `SELECT SUM(data_cadastro >= CURDATE()) AS hoje,
              SUM(data_cadastro >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS semana,
              COUNT(DISTINCT CASE WHEN data_cadastro >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN ip END) AS ips30
       FROM administradores_acessos`
    ),
  ]);

  res.render('acessos/listar', {
    pagina: 'acessos',
    titulo: 'Acessos',
    acessos,
    administradores,
    resumo: { hoje: Number(resumo.hoje) || 0, semana: Number(resumo.semana) || 0, ips30: Number(resumo.ips30) || 0 },
    filtros: { administrador, de, ate },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
