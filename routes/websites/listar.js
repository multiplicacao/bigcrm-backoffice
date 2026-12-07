// Websites das contas (leitura com filtros): criados e editados no painel (Marketing → Websites).
const express = require('express');
const pool = require('../../config/db');
const { STATUS_WEBSITE, statusWebsite } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;
const DIAS_VISITAS = 30;

router.get('/websites', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const status = ['0', '1'].includes(req.query.status) ? Number(req.query.status) : null;
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    const like = `%${q}%`;
    if (/^\d+$/.test(q)) { where.push('(w.id = ? OR w.nome LIKE ? OR w.url_dominio LIKE ?)'); params.push(Number(q), like, like); }
    else { where.push('(w.nome LIKE ? OR w.titulo LIKE ? OR w.url_dominio LIKE ?)'); params.push(like, like, like); }
  }
  if (conta) { where.push('w.conta = ?'); params.push(conta); }
  // Status diferente de 1 é inativo (mesma regra do painel).
  if (status === 1) where.push('w.status = 1');
  if (status === 0) where.push('(w.status IS NULL OR w.status <> 1)');
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM websites w LEFT JOIN contas c ON c.id = w.conta';

  const [[[{ total }]], [websites], [contas]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT w.id, w.nome, w.titulo, w.url_dominio, w.status, w.data_cadastro, w.conta, c.nome AS conta_nome,
              (SELECT COUNT(*) FROM websites_paginas p WHERE p.website = w.id) AS paginas,
              (SELECT COUNT(*) FROM ferramenta_noticias n WHERE n.website = w.id AND n.publicar_blog = 1) AS posts,
              (SELECT COUNT(*) FROM websites_visitas v WHERE v.website = w.id AND v.data_visita >= NOW() - INTERVAL ? DAY) AS visitas
       ${from} ${sqlWhere}
       ORDER BY w.data_cadastro DESC
       LIMIT ? OFFSET ?`,
      [DIAS_VISITAS, ...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT DISTINCT c.id, c.nome FROM contas c JOIN websites w ON w.conta = c.id ORDER BY c.nome'),
  ]);

  res.render('websites/listar', {
    pagina: 'websites',
    titulo: 'Websites',
    websites: websites.map((w) => ({ ...w, st: statusWebsite(w.status) })),
    contas,
    opcoesStatus: STATUS_WEBSITE,
    diasVisitas: DIAS_VISITAS,
    filtros: { q, conta, status },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
