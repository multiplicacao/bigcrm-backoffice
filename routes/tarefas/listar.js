// Tarefas das contas (leitura com filtros): criadas no painel. Sem escrita.
const express = require('express');
const pool = require('../../config/db');
const { situacaoTarefa } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;
const SITUACOES = [
  { id: 'pendentes', nome: 'Pendentes' },
  { id: 'atrasadas', nome: 'Atrasadas' },
  { id: 'concluidas', nome: 'Concluídas' },
];

router.get('/tarefas', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const projeto = parseInt(req.query.projeto, 10) || null;
  const situacao = SITUACOES.some((s) => s.id === req.query.situacao) ? req.query.situacao : '';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) { where.push('(t.nome LIKE ? OR t.descricao LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (conta) { where.push('t.conta = ?'); params.push(conta); }
  if (projeto) { where.push('t.projeto = ?'); params.push(projeto); }
  if (situacao === 'concluidas') where.push('t.realizada = 1');
  else if (situacao === 'pendentes') where.push('(t.realizada IS NULL OR t.realizada <> 1)');
  else if (situacao === 'atrasadas') where.push('(t.realizada IS NULL OR t.realizada <> 1) AND t.data_planejada < NOW()');
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM tarefas t
                LEFT JOIN contas c ON c.id = t.conta
                LEFT JOIN usuarios u ON u.id = t.usuario
                LEFT JOIN projetos p ON p.id = t.projeto`;

  const [[[{ total }]], [tarefas], [contas]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT t.id, t.nome, t.descricao, t.realizada, t.data_planejada, t.data_realizado, t.conta, t.projeto,
              c.nome AS conta_nome, u.nome AS usuario_nome, p.nome AS projeto_nome
       ${from} ${sqlWhere}
       ORDER BY t.data_planejada IS NULL, t.data_planejada DESC, t.id DESC
       LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT id, nome FROM contas ORDER BY nome'),
  ]);

  let projetoNome = null;
  if (projeto) {
    const [[p]] = await pool.query('SELECT nome FROM projetos WHERE id = ?', [projeto]);
    projetoNome = p ? p.nome : null;
  }

  res.render('tarefas/listar', {
    pagina: 'tarefas',
    titulo: 'Tarefas',
    tarefas: tarefas.map((t) => ({ ...t, sit: situacaoTarefa(t) })),
    contas,
    situacoes: SITUACOES,
    projetoNome,
    filtros: { q, conta, projeto, situacao },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
