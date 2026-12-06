// Detalhe de um cliente de conta (leitura): dados cadastrais, projetos e tarefas ligados a ele.
const express = require('express');
const pool = require('../../config/db');
const { statusCliente, statusProjeto, situacaoTarefa } = require('../../config/rotulos');

const router = express.Router();
const LIMITE = 50;

router.get('/clientes/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const [[cliente]] = await pool.query(
    `SELECT cl.*, c.nome AS conta_nome FROM clientes cl LEFT JOIN contas c ON c.id = cl.conta WHERE cl.id = ?`,
    [id]
  );
  if (!cliente) return next();

  const [[projetos], [tarefas]] = await Promise.all([
    pool.query('SELECT id, nome, status, data_prevista FROM projetos WHERE cliente = ? ORDER BY data_cadastro DESC LIMIT ?', [id, LIMITE]),
    pool.query(
      `SELECT t.id, t.nome, t.descricao, t.realizada, t.data_planejada, u.nome AS usuario_nome
       FROM tarefas t LEFT JOIN usuarios u ON u.id = t.usuario
       WHERE t.cliente = ? ORDER BY t.data_planejada DESC, t.id DESC LIMIT ?`,
      [id, LIMITE]
    ),
  ]);

  res.render('clientes/detalhe', {
    pagina: 'clientes',
    titulo: cliente.nome || `Cliente #${cliente.id}`,
    cliente: { ...cliente, st: statusCliente(cliente.status) },
    projetos: projetos.map((p) => ({ ...p, st: statusProjeto(p.status) })),
    tarefas: tarefas.map((t) => ({ ...t, sit: situacaoTarefa(t) })),
    limite: LIMITE,
  });
});

module.exports = router;
