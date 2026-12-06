// Detalhe de um projeto (leitura): dados do projeto e as tarefas dele.
const express = require('express');
const pool = require('../../config/db');
const { statusProjeto, situacaoTarefa } = require('../../config/rotulos');

const router = express.Router();
const LIMITE = 100;

router.get('/projetos/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const [[projeto]] = await pool.query(
    `SELECT p.id, p.nome, p.status, p.data_cadastro, p.data_prevista, p.data_realizada, p.acesso,
            p.conta, c.nome AS conta_nome, p.cliente, cl.nome AS cliente_nome
     FROM projetos p LEFT JOIN contas c ON c.id = p.conta LEFT JOIN clientes cl ON cl.id = p.cliente
     WHERE p.id = ?`,
    [id]
  );
  if (!projeto) return next();

  const [tarefas] = await pool.query(
    `SELECT t.id, t.nome, t.descricao, t.realizada, t.data_planejada, t.data_realizado,
            t.horas_planejadas, t.horas_realizadas, u.nome AS usuario_nome
     FROM tarefas t LEFT JOIN usuarios u ON u.id = t.usuario
     WHERE t.projeto = ?
     ORDER BY t.realizada, t.data_planejada, t.id
     LIMIT ?`,
    [id, LIMITE]
  );

  res.render('projetos/detalhe', {
    pagina: 'projetos',
    titulo: projeto.nome || `Projeto #${projeto.id}`,
    projeto: { ...projeto, st: statusProjeto(projeto.status) },
    tarefas: tarefas.map((t) => ({ ...t, sit: situacaoTarefa(t) })),
    limite: LIMITE,
  });
});

module.exports = router;
