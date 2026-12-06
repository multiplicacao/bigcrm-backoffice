// Projetos das contas (leitura com filtros): criados no painel. Sem escrita.
const express = require('express');
const pool = require('../../config/db');
const { STATUS_PROJETO, statusProjeto } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;

router.get('/projetos', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const status = ['0', '1', '2', '3'].includes(req.query.status) ? Number(req.query.status) : null;
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) { where.push('(p.id = ? OR p.nome LIKE ?)'); params.push(Number(q), `%${q}%`); }
    else { where.push('p.nome LIKE ?'); params.push(`%${q}%`); }
  }
  if (conta) { where.push('p.conta = ?'); params.push(conta); }
  if (status !== null) { where.push('p.status = ?'); params.push(status); }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM projetos p LEFT JOIN contas c ON c.id = p.conta LEFT JOIN clientes cl ON cl.id = p.cliente';

  const [[[{ total }]], [projetos], [contas]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT p.id, p.nome, p.status, p.data_cadastro, p.data_prevista, p.data_realizada, p.conta, p.cliente,
              c.nome AS conta_nome, cl.nome AS cliente_nome,
              (SELECT COUNT(*) FROM tarefas t WHERE t.projeto = p.id) AS tarefas_total,
              (SELECT COUNT(*) FROM tarefas t WHERE t.projeto = p.id AND t.realizada = 1) AS tarefas_feitas
       ${from} ${sqlWhere}
       ORDER BY p.data_cadastro DESC
       LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT id, nome FROM contas ORDER BY nome'),
  ]);

  res.render('projetos/listar', {
    pagina: 'projetos',
    titulo: 'Projetos',
    projetos: projetos.map((p) => ({ ...p, st: statusProjeto(p.status) })),
    contas,
    opcoesStatus: STATUS_PROJETO,
    filtros: { q, conta, status },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
