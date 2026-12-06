// Modelos de páginas (CRUD real, criar/editar em MODAL + exclusão com confirmação).
// Modelos globais usados pelo editor de páginas do bigcrm-painel (agrupados por categoria).
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();
const CAMPOS = 'id, nome, descricao, categoria, html_conteudo, data_cadastro';

function validar(body) {
  const erros = {};
  const nome = String(body.nome || '').trim();
  if (!nome) erros.nome = 'Informe o nome do modelo.';
  else if (nome.length > 255) erros.nome = 'Máximo de 255 caracteres.';
  const categoria = String(body.categoria || '').trim();
  if (categoria.length > 100) erros.categoria = 'Máximo de 100 caracteres.';
  if (Object.keys(erros).length) return { erros };
  return {
    dados: {
      nome,
      descricao: String(body.descricao || '').trim() || null,
      categoria: categoria || null,
      html_conteudo: String(body.html_conteudo || '') || null,
    },
  };
}

router.get('/paginas-modelos', async (req, res) => {
  const [modelos] = await pool.query(`SELECT ${CAMPOS} FROM ferramenta_paginas_modelos ORDER BY categoria, nome`);
  const categorias = [...new Set(modelos.map((m) => m.categoria).filter(Boolean))].sort();
  res.render('paginas-modelos/listar', { pagina: 'paginas-modelos', titulo: 'Modelos de páginas', modelos, categorias });
});

router.post('/paginas-modelos', async (req, res) => {
  const { dados, erros } = validar(req.body);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });
  const [r] = await pool.query(
    `INSERT INTO ferramenta_paginas_modelos (nome, descricao, categoria, html_conteudo, data_cadastro)
     VALUES (?, ?, ?, ?, NOW())`,
    [dados.nome, dados.descricao, dados.categoria, dados.html_conteudo]
  );
  const [[modelo]] = await pool.query(`SELECT ${CAMPOS} FROM ferramenta_paginas_modelos WHERE id = ?`, [r.insertId]);
  res.status(201).json({ modelo });
});

router.put('/paginas-modelos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { dados, erros } = validar(req.body);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });
  const [r] = await pool.query(
    'UPDATE ferramenta_paginas_modelos SET nome = ?, descricao = ?, categoria = ?, html_conteudo = ? WHERE id = ?',
    [dados.nome, dados.descricao, dados.categoria, dados.html_conteudo, id]
  );
  if (!r.affectedRows) return res.status(404).json({ erro: 'Modelo não encontrado.' });
  const [[modelo]] = await pool.query(`SELECT ${CAMPOS} FROM ferramenta_paginas_modelos WHERE id = ?`, [id]);
  res.json({ modelo });
});

router.delete('/paginas-modelos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [r] = await pool.query('DELETE FROM ferramenta_paginas_modelos WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ erro: 'Modelo não encontrado.' });
  res.json({ ok: true });
});

module.exports = router;
