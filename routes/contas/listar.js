// Contas (CRUD real sem criação): as contas nascem no cadastro do bigcrm-painel.
// A edição é rota própria (/contas/:id, ver detalhe.js).
const express = require('express');
const pool = require('../../config/db');
const { STATUS_CONTA } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;

router.get('/contas', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const plano = parseInt(req.query.plano, 10) || null;
  const status = STATUS_CONTA.some((s) => s.id === req.query.status) ? req.query.status : '';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) {
      where.push('(c.id = ? OR c.nome LIKE ?)');
      params.push(Number(q), `%${q}%`);
    } else {
      where.push('c.nome LIKE ?');
      params.push(`%${q}%`);
    }
  }
  if (plano) {
    where.push('c.plano = ?');
    params.push(plano);
  }
  if (status === 'ativo') where.push("c.status = 'ativo'");
  if (status === 'pendente') where.push("c.status = 'pendente'");
  if (status === 'inadimplente') where.push("c.status = 'inadimplente'");
  if (status === 'inativo') where.push("(c.status IS NULL OR c.status NOT IN ('ativo', 'pendente', 'inadimplente'))");
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM contas c ${sqlWhere}`, params);
  const [contas] = await pool.query(
    `SELECT c.id, c.nome, c.data_cadastro, c.status, c.plano, p.nome AS plano_nome
     FROM contas c
     LEFT JOIN contas_planos p ON p.id = c.plano
     ${sqlWhere}
     ORDER BY c.data_cadastro DESC
     LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
  );
  const [planos] = await pool.query('SELECT id, nome FROM contas_planos ORDER BY valor, id');

  res.render('contas/listar', {
    pagina: 'contas',
    titulo: 'Contas',
    contas,
    planos,
    filtros: { q, plano, status },
    paginacao: { pag, total, paginas: Math.max(Math.ceil(total / POR_PAGINA), 1) },
  });
});

module.exports = router;
