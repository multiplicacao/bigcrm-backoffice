// Mensalidades cobradas pela Vindi (leitura): uma linha por tentativa de cobrança (vindi_cobrancas, gravada pelo painel).
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();
const POR_PAGINA = 50;
const STATUS = ['aprovada', 'pendente', 'aguardando_pagamento', 'reprovada', 'erro'];

router.get('/pagamentos/vindi', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const status = STATUS.includes(req.query.status) ? req.query.status : '';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) { where.push('(co.conta_id = ? OR c.nome LIKE ?)'); params.push(Number(q), `%${q}%`); }
    else { where.push('c.nome LIKE ?'); params.push(`%${q}%`); }
  }
  if (status) { where.push('co.status = ?'); params.push(status); }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM vindi_cobrancas co LEFT JOIN contas c ON c.id = co.conta_id';

  let total = 0;
  let cobrancas = [];
  let semTabela = false;
  try {
    [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params);
    [cobrancas] = await pool.query(
      `SELECT co.id, co.conta_id, co.vindi_transaction_id, co.status, co.forma_pagamento, co.valor, co.tentativa,
              co.vencimento, co.pago_em, co.erro, co.criado_em, c.nome AS conta_nome
       ${from} ${sqlWhere} ORDER BY co.id DESC LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    );
  } catch (err) {
    if (err.code !== 'ER_NO_SUCH_TABLE') throw err;
    semTabela = true;
  }

  res.render('pagamentos/vindi', {
    pagina: 'pagamentos',
    titulo: 'Mensalidades (Vindi)',
    cobrancas,
    semTabela,
    statusDisponiveis: STATUS,
    filtros: { q, status },
    paginacao: { pag, total, paginas: Math.max(Math.ceil(total / POR_PAGINA), 1) },
  });
});

module.exports = router;
