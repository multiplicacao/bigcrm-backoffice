// Usuários das contas (leitura com ação pontual em modal): o painel cria e mantém os usuários;
// o BackOffice lista com filtros e só troca perfil e status (PUT /usuarios/:id, JSON).
const express = require('express');
const pool = require('../../config/db');
const { PERFIS, STATUS_USUARIO, perfil, statusUsuario } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 50;
const CAMPOS = `u.id, u.nome, u.email, u.perfil, u.status, u.data_cadastro, u.conta, c.nome AS conta_nome`;

const comRotulos = (u) => ({ ...u, perfil_rotulo: perfil(u.perfil), status_rotulo: statusUsuario(u.status) });

router.get('/usuarios', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const perfilFiltro = PERFIS.some((p) => p.id === req.query.perfil) ? req.query.perfil : '';
  // Padrão "ativos", como no painel. "todos" mostra também os excluídos (status -1).
  const status = ['ativos', 'excluidos', 'todos'].includes(req.query.status) ? req.query.status : 'ativos';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    if (/^\d+$/.test(q)) {
      where.push('(u.id = ? OR u.nome LIKE ? OR u.email LIKE ?)');
      params.push(Number(q), `%${q}%`, `%${q}%`);
    } else {
      where.push('(u.nome LIKE ? OR u.email LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
  }
  if (conta) { where.push('u.conta = ?'); params.push(conta); }
  if (perfilFiltro) { where.push('u.perfil = ?'); params.push(perfilFiltro); }
  if (status === 'ativos') where.push('u.status = 1');
  else if (status === 'excluidos') where.push('u.status = -1');
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = 'FROM usuarios u LEFT JOIN contas c ON c.id = u.conta';

  const [[[{ total }]], [usuarios], [contas]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(`SELECT ${CAMPOS} ${from} ${sqlWhere} ORDER BY u.nome LIMIT ? OFFSET ?`, [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]),
    pool.query('SELECT id, nome FROM contas ORDER BY nome'),
  ]);

  res.render('usuarios/listar', {
    pagina: 'usuarios',
    titulo: 'Usuários',
    usuarios: usuarios.map(comRotulos),
    contas,
    perfis: PERFIS,
    opcoesStatus: STATUS_USUARIO,
    filtros: { q, conta, perfil: perfilFiltro, status },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

router.put('/usuarios/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [[atual]] = await pool.query('SELECT id, conta, perfil, status FROM usuarios WHERE id = ?', [id || 0]);
  if (!atual) return res.status(404).json({ erro: 'Usuário não encontrado.' });

  const novoPerfil = String(req.body.perfil || '');
  const novoStatus = Number(req.body.status);
  const erros = {};
  if (!PERFIS.some((p) => p.id === novoPerfil)) erros.perfil = 'Escolha um perfil.';
  if (!STATUS_USUARIO.some((s) => s.id === novoStatus)) erros.status = 'Escolha um status.';

  // A conta não pode ficar sem gestor ativo: só o gestor configura a conta no painel.
  const eraGestorAtivo = atual.perfil === 'gestor' && Number(atual.status) === 1;
  const continuaGestorAtivo = novoPerfil === 'gestor' && novoStatus === 1;
  if (!Object.keys(erros).length && eraGestorAtivo && !continuaGestorAtivo) {
    const [[{ outros }]] = await pool.query(
      "SELECT COUNT(*) AS outros FROM usuarios WHERE conta = ? AND perfil = 'gestor' AND status = 1 AND id <> ?",
      [atual.conta, id]
    );
    if (!Number(outros)) {
      const msg = 'É o único gestor ativo da conta. Promova outro usuário a gestor antes.';
      if (novoPerfil !== 'gestor') erros.perfil = msg;
      else erros.status = msg;
    }
  }
  if (Object.keys(erros).length) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  await pool.query('UPDATE usuarios SET perfil = ?, status = ? WHERE id = ?', [novoPerfil, novoStatus, id]);
  const [[usuario]] = await pool.query(`SELECT ${CAMPOS} FROM usuarios u LEFT JOIN contas c ON c.id = u.conta WHERE u.id = ?`, [id]);
  res.json({ usuario: comRotulos(usuario) });
});

module.exports = router;
