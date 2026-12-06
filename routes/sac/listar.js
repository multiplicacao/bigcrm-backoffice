// SAC (leitura com filtros): chamados abertos pelas contas no bigcrm-painel. O BackOffice não cria chamados.
const express = require('express');
const pool = require('../../config/db');
const { carregarSituacoes, situacao } = require('../../config/sac');

const router = express.Router();
const POR_PAGINA = 50;

router.get('/sac', async (req, res) => {
  const situacoes = await carregarSituacoes();
  const q = String(req.query.q || '').trim();
  const sit = /^\d+$/.test(String(req.query.situacao || '')) && situacoes.some((s) => s.id === Number(req.query.situacao))
    ? Number(req.query.situacao) : null;
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) {
      where.push('(s.id = ? OR s.assunto LIKE ? OR c.nome LIKE ?)');
      params.push(Number(q), `%${q}%`, `%${q}%`);
    } else {
      where.push('(s.assunto LIKE ? OR c.nome LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
  }
  if (sit === 0) where.push('(s.situacao IS NULL OR s.situacao = 0)');
  else if (sit !== null) {
    where.push('s.situacao = ?');
    params.push(sit);
  }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM sac_chamados s
                LEFT JOIN contas c ON c.id = s.conta
                LEFT JOIN usuarios u ON u.id = s.usuario`;

  const [[totais]] = await pool.query(`
    SELECT COUNT(*) AS total,
           SUM(situacao IS NULL OR situacao = 0) AS abertos,
           SUM(situacao = 1) AS andamento,
           SUM(situacao = 2) AS fechados
    FROM sac_chamados
  `);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params);
  const [chamados] = await pool.query(
    `SELECT s.id, s.assunto, s.situacao, s.data_cadastro, s.conta, s.nota,
            c.nome AS conta_nome, u.nome AS usuario_nome
     ${from} ${sqlWhere}
     ORDER BY s.data_cadastro DESC
     LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
  );

  res.render('sac/listar', {
    pagina: 'sac',
    titulo: 'SAC — Chamados',
    chamados: chamados.map((c) => ({ ...c, sit: situacao(situacoes, c.situacao) })),
    totais: {
      total: Number(totais.total) || 0,
      abertos: Number(totais.abertos) || 0,
      andamento: Number(totais.andamento) || 0,
      fechados: Number(totais.fechados) || 0,
    },
    situacoes,
    filtros: { q, situacao: sit },
    paginacao: { pag, total, paginas: Math.max(Math.ceil(total / POR_PAGINA), 1) },
  });
});

module.exports = router;
