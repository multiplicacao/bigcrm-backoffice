// Situações do SAC (CRUD real, criar/editar em modal): tabela sac_chamados_situacoes.
// Regras fixas em config/sac.js: 0 "Aberto" não fica na tabela; 1 e 2 só podem ser renomeadas.
// Registrado em app.js ANTES de routes/sac/detalhe.js (rota específica antes de /sac/:id).
const express = require('express');
const pool = require('../../config/db');
const { PROTEGIDAS, carregarSituacoes } = require('../../config/sac');

const router = express.Router();

async function contarUso() {
  const [rows] = await pool.query(
    'SELECT COALESCE(situacao, 0) AS id, COUNT(*) AS n FROM sac_chamados GROUP BY COALESCE(situacao, 0)'
  );
  return Object.fromEntries(rows.map((r) => [Number(r.id), Number(r.n)]));
}

async function listar() {
  const [situacoes, uso] = await Promise.all([carregarSituacoes(), contarUso()]);
  return situacoes.map((s) => ({ ...s, chamados: uso[s.id] || 0 }));
}

async function validar(body, id) {
  const nome = String(body.nome || '').trim();
  const erros = {};
  if (!nome) erros.nome = 'Informe o nome.';
  else if (nome.length > 60) erros.nome = 'Use até 60 caracteres.';
  else {
    const repetida = (await carregarSituacoes()).find((s) => s.id !== id && s.nome.toLowerCase() === nome.toLowerCase());
    if (repetida) erros.nome = 'Já existe uma situação com este nome.';
  }
  return Object.keys(erros).length ? { erros } : { nome };
}

router.get('/sac/situacoes', async (req, res) => {
  res.render('sac/situacoes', { pagina: 'sac-situacoes', titulo: 'Situações dos chamados', situacoes: await listar() });
});

router.post('/sac/situacoes', async (req, res) => {
  const { nome, erros } = await validar(req.body, null);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  // Ids 1 e 2 são reservados: se a tabela ainda estiver vazia, o AUTO_INCREMENT entregaria 1.
  const [[{ maior }]] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maior FROM sac_chamados_situacoes');
  const novoId = Math.max(Number(maior) + 1, 3);
  await pool.query('INSERT INTO sac_chamados_situacoes (id, nome, data_cadastro) VALUES (?, ?, NOW())', [novoId, nome]);
  res.status(201).json({ situacoes: await listar() });
});

router.put('/sac/situacoes/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(422).json({ erro: '"Aberto" é a situação inicial do painel e não pode ser editada.' });

  const existe = (await carregarSituacoes()).some((s) => s.id === id);
  if (!existe) return res.status(404).json({ erro: 'Situação não encontrada.' });

  const { nome, erros } = await validar(req.body, id);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  // 1 e 2 podem ainda não estar gravadas (valem os nomes padrão): grava com o id fixo.
  await pool.query(
    'INSERT INTO sac_chamados_situacoes (id, nome, data_cadastro) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE nome = VALUES(nome)',
    [id, nome]
  );
  res.json({ situacoes: await listar() });
});

router.delete('/sac/situacoes/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id || PROTEGIDAS.includes(id)) {
    return res.status(409).json({ erro: 'Esta situação é usada pelo painel e não pode ser excluída. Você pode renomeá-la.' });
  }
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM sac_chamados WHERE situacao = ?', [id]);
  if (Number(n) > 0) {
    return res.status(409).json({ erro: `Há ${n} chamado(s) nesta situação. Mude a situação deles antes de excluir.` });
  }
  const [r] = await pool.query('DELETE FROM sac_chamados_situacoes WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ erro: 'Situação não encontrada.' });
  res.json({ situacoes: await listar() });
});

module.exports = router;
