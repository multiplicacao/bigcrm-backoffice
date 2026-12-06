// Planos (CRUD real, criar/editar em MODAL): a página lista e os endpoints JSON criam/editam.
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();
const CAMPOS = 'id, nome, descricao, valor, usuarios, clientes, projetos, espaco, data_cadastro';

// Valida o corpo do modal. Retorna { dados } ou { erros: { campo: mensagem } }.
function validar(body) {
  const erros = {};
  const nome = String(body.nome || '').trim();
  if (!nome) erros.nome = 'Informe o nome.';
  else if (nome.length > 100) erros.nome = 'Máximo de 100 caracteres.';

  const valor = Number(String(body.valor ?? '').replace(',', '.'));
  if (body.valor === '' || body.valor === undefined || Number.isNaN(valor) || valor < 0) erros.valor = 'Informe um valor válido.';

  const inteiros = {};
  for (const campo of ['usuarios', 'clientes', 'projetos', 'espaco']) {
    const n = Number(body[campo]);
    if (body[campo] === '' || body[campo] === undefined || !Number.isInteger(n) || n < 0) erros[campo] = 'Número inteiro ≥ 0.';
    inteiros[campo] = n;
  }

  if (Object.keys(erros).length) return { erros };
  return { dados: { nome, descricao: String(body.descricao || '').trim() || null, valor, ...inteiros } };
}

router.get('/planos', async (req, res) => {
  const [planos] = await pool.query(
    `SELECT p.${CAMPOS.split(', ').join(', p.')},
            (SELECT COUNT(*) FROM contas c WHERE c.plano = p.id) AS contas
     FROM contas_planos p
     ORDER BY p.valor, p.id`
  );
  res.render('planos/listar', { pagina: 'planos', titulo: 'Planos', planos });
});

router.post('/planos', async (req, res) => {
  const { dados, erros } = validar(req.body);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  const [r] = await pool.query(
    `INSERT INTO contas_planos (nome, descricao, valor, usuarios, clientes, projetos, espaco, data_cadastro)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
    [dados.nome, dados.descricao, dados.valor, dados.usuarios, dados.clientes, dados.projetos, dados.espaco]
  );
  const [[plano]] = await pool.query(`SELECT ${CAMPOS} FROM contas_planos WHERE id = ?`, [r.insertId]);
  res.status(201).json({ plano: { ...plano, contas: 0 } });
});

router.put('/planos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { dados, erros } = validar(req.body);
  if (erros) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  const [r] = await pool.query(
    `UPDATE contas_planos SET nome = ?, descricao = ?, valor = ?, usuarios = ?, clientes = ?, projetos = ?, espaco = ?
     WHERE id = ?`,
    [dados.nome, dados.descricao, dados.valor, dados.usuarios, dados.clientes, dados.projetos, dados.espaco, id]
  );
  if (!r.affectedRows) return res.status(404).json({ erro: 'Plano não encontrado.' });

  const [[plano]] = await pool.query(
    `SELECT ${CAMPOS}, (SELECT COUNT(*) FROM contas c WHERE c.plano = contas_planos.id) AS contas
     FROM contas_planos WHERE id = ?`,
    [id]
  );
  res.json({ plano });
});

module.exports = router;
