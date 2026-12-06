// Pagamentos (leitura): histórico de pagamentos das contas, sem escrita.
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();
const POR_PAGINA = 50;

router.get('/pagamentos', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const status = String(req.query.status || '').trim();
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) {
      where.push('(pg.id = ? OR pg.conta = ? OR c.nome LIKE ? OR pg.descricao LIKE ?)');
      params.push(Number(q), Number(q), `%${q}%`, `%${q}%`);
    } else {
      where.push('(c.nome LIKE ? OR pg.descricao LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
  }
  if (status) {
    where.push('LOWER(pg.status) = ?');
    params.push(status.toLowerCase());
  }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM contas_pagamentos pg
                LEFT JOIN contas c ON c.id = pg.conta
                LEFT JOIN contas_planos p ON p.id = pg.plano`;

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params);
  const [pagamentos] = await pool.query(
    `SELECT pg.id, pg.data_cadastro, pg.conta, pg.valor, pg.metodo_pagamento, pg.descricao, pg.status,
            c.nome AS conta_nome, p.nome AS plano_nome
     ${from} ${sqlWhere}
     ORDER BY pg.data_cadastro DESC
     LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
  );
  const [statusRows] = await pool.query(
    "SELECT DISTINCT LOWER(status) AS status FROM contas_pagamentos WHERE status IS NOT NULL AND status <> '' ORDER BY 1"
  );

  res.render('pagamentos/listar', {
    pagina: 'pagamentos',
    titulo: 'Pagamentos',
    pagamentos,
    statusDisponiveis: statusRows.map((r) => r.status),
    filtros: { q, status },
    paginacao: { pag, total, paginas: Math.max(Math.ceil(total / POR_PAGINA), 1) },
  });
});

module.exports = router;
