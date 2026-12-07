// Detalhe da conta (rota própria): dados, cadastro pelo site, totais, usuários, projetos e clientes;
// edição de plano e status (ativar uma conta 'pendente' libera o login no painel).
const express = require('express');
const pool = require('../../config/db');
const { STATUS_CONTA } = require('../../config/rotulos');

const router = express.Router();
const LIMITE_LISTA = 50;

async function carregar(id) {
  const [[conta]] = await pool.query(
    `SELECT c.id, c.nome, c.data_cadastro, c.status, c.plano, c.plano_expirar, c.valor_hora, c.chave_unica,
            p.nome AS plano_nome
     FROM contas c
     LEFT JOIN contas_planos p ON p.id = c.plano
     WHERE c.id = ?`,
    [id]
  );
  if (!conta) return null;

  const [[usuarios], [projetos], [clientes], [[totais]], [planos]] = await Promise.all([
    pool.query(
      'SELECT id, nome, email, perfil, status FROM usuarios WHERE conta = ? AND status <> -1 ORDER BY nome',
      [id]
    ),
    pool.query('SELECT id, nome, status FROM projetos WHERE conta = ? ORDER BY nome LIMIT ?', [id, LIMITE_LISTA]),
    pool.query('SELECT id, nome, status FROM clientes WHERE conta = ? ORDER BY nome LIMIT ?', [id, LIMITE_LISTA]),
    pool.query(
      `SELECT (SELECT COUNT(*) FROM projetos WHERE conta = ?) AS projetos,
              (SELECT COUNT(*) FROM clientes WHERE conta = ?) AS clientes`,
      [id, id]
    ),
    pool.query('SELECT id, nome FROM contas_planos ORDER BY valor, id'),
  ]);

  return { conta, usuarios, projetos, clientes, totais, planos, cadastro: await carregarCadastro(id) };
}

// Dados do cadastro feito pelo site (contas_cadastros, criada pelo bigcrm-painel). Conta antiga ou
// tabela ainda não criada no banco: sem card de cadastro.
async function carregarCadastro(id) {
  try {
    const [[cadastro]] = await pool.query(
      `SELECT nome, email, telefone, empresa, site, plano, plano_valor, servicos, lead, data_cadastro
       FROM contas_cadastros WHERE conta = ? ORDER BY id DESC LIMIT 1`,
      [id]
    );
    return cadastro || null;
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return null;
    throw err;
  }
}

function renderizar(res, dados, extra = {}) {
  res.render('contas/detalhe', {
    pagina: 'contas',
    titulo: dados.conta.nome || `Conta #${dados.conta.id}`,
    ...dados,
    limiteLista: LIMITE_LISTA,
    erro: null,
    salvo: false,
    ...extra,
  });
}

router.get('/contas/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const dados = await carregar(id);
  if (!dados) return next();
  renderizar(res, dados, { salvo: req.query.salvo === '1' });
});

router.post('/contas/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const dados = await carregar(id);
  if (!dados) return next();

  const plano = parseInt(req.body.plano, 10);
  const status = req.body.status;
  if (!dados.planos.some((p) => p.id === plano)) return renderizar(res.status(400), dados, { erro: 'Selecione um plano válido.' });
  if (!STATUS_CONTA.some((s) => s.id === status)) return renderizar(res.status(400), dados, { erro: 'Selecione um status válido.' });

  await pool.query('UPDATE contas SET plano = ?, status = ? WHERE id = ?', [plano, status, id]);
  res.redirect(`/contas/${id}?salvo=1`);
});

module.exports = router;
