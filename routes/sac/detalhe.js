// Detalhe do chamado: conversa, resposta do administrador e troca de situação (ambas via fetch, JSON).
const express = require('express');
const pool = require('../../config/db');
const { FECHADO, carregarSituacoes, situacao } = require('../../config/sac');

const router = express.Router();

async function buscarChamado(id) {
  const [[chamado]] = await pool.query(
    `SELECT s.id, s.assunto, s.descricao, s.situacao, s.data_cadastro, s.conta, s.usuario, s.nota,
            c.nome AS conta_nome, u.nome AS usuario_nome, u.email AS usuario_email
     FROM sac_chamados s
     LEFT JOIN contas c ON c.id = s.conta
     LEFT JOIN usuarios u ON u.id = s.usuario
     WHERE s.id = ?`,
    [id]
  );
  return chamado || null;
}

// Rotas específicas (/sac/:id/<ação>) antes da genérica /sac/:id.
router.post('/sac/:id/responder', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const descricao = String(req.body.descricao || '').trim();
  if (!descricao) return res.status(422).json({ erro: 'Escreva a resposta.', erros: { descricao: 'Escreva a resposta.' } });

  const chamado = await buscarChamado(id);
  if (!chamado) return res.status(404).json({ erro: 'Chamado não encontrado.' });
  if (Number(chamado.situacao) === FECHADO) return res.status(409).json({ erro: 'Chamado fechado não recebe novas respostas.' });

  const [r] = await pool.query(
    'INSERT INTO sac_chamados_interacoes (data_cadastro, chamado, descricao, administrador) VALUES (NOW(), ?, ?, ?)',
    [id, descricao, req.session.admin.id]
  );
  const [[interacao]] = await pool.query(
    `SELECT i.id, i.data_cadastro, i.descricao, i.administrador, a.nome AS administrador_nome
     FROM sac_chamados_interacoes i LEFT JOIN administradores a ON a.id = i.administrador
     WHERE i.id = ?`,
    [r.insertId]
  );
  res.status(201).json({ interacao });
});

router.post('/sac/:id/situacao', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const nova = Number(req.body.situacao);
  const situacoes = await carregarSituacoes();
  if (!situacoes.some((s) => s.id === nova)) return res.status(422).json({ erro: 'Situação inválida.' });

  const [r] = await pool.query('UPDATE sac_chamados SET situacao = ? WHERE id = ?', [nova, id]);
  if (!r.affectedRows) return res.status(404).json({ erro: 'Chamado não encontrado.' });
  res.json({ situacao: situacao(situacoes, nova) });
});

router.get('/sac/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const chamado = await buscarChamado(id);
  if (!chamado) return next();

  const [interacoes] = await pool.query(
    `SELECT i.id, i.data_cadastro, i.descricao, i.administrador, a.nome AS administrador_nome
     FROM sac_chamados_interacoes i LEFT JOIN administradores a ON a.id = i.administrador
     WHERE i.chamado = ?
     ORDER BY i.data_cadastro, i.id`,
    [id]
  );

  const situacoes = await carregarSituacoes();
  res.render('sac/detalhe', {
    pagina: 'sac',
    titulo: `Chamado #${chamado.id}`,
    chamado: { ...chamado, sit: situacao(situacoes, chamado.situacao) },
    interacoes,
    situacoes,
    fechado: FECHADO,
  });
});

module.exports = router;
