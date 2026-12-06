// Clientes das contas (leitura com filtros): cadastrados pelas contas no painel. Sem escrita.
const express = require('express');
const pool = require('../../config/db');
const { STATUS_CLIENTE, statusCliente } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;

router.get('/clientes', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const status = ['0', '1'].includes(req.query.status) ? Number(req.query.status) : null;
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    const like = `%${q}%`;
    if (/^\d+$/.test(q)) {
      where.push('(cl.id = ? OR cl.nome LIKE ? OR cl.empresa_razaosocial LIKE ? OR cl.empresa_cnpj LIKE ?)');
      params.push(Number(q), like, like, like);
    } else {
      where.push('(cl.nome LIKE ? OR cl.empresa_razaosocial LIKE ? OR cl.empresa_cnpj LIKE ? OR cl.contato_email LIKE ? OR cl.contato_nome LIKE ?)');
      params.push(like, like, like, like, like);
    }
  }
  if (conta) { where.push('cl.conta = ?'); params.push(conta); }
  if (status !== null) { where.push('cl.status = ?'); params.push(status); }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM clientes cl LEFT JOIN contas c ON c.id = cl.conta';

  const [[[{ total }]], [clientes], [contas]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT cl.id, cl.nome, cl.status, cl.data_cadastro, cl.conta, c.nome AS conta_nome,
              cl.empresa_razaosocial, cl.endereco_cidade, cl.endereco_estado, cl.contato_nome, cl.contato_email, cl.contato_telefone
       ${from} ${sqlWhere}
       ORDER BY cl.nome
       LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT id, nome FROM contas ORDER BY nome'),
  ]);

  res.render('clientes/listar', {
    pagina: 'clientes',
    titulo: 'Clientes das contas',
    clientes: clientes.map((cl) => ({ ...cl, st: statusCliente(cl.status) })),
    contas,
    opcoesStatus: STATUS_CLIENTE,
    filtros: { q, conta, status },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
