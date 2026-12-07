// Notícias e posts de blog das contas (leitura com filtros): criados no painel (Marketing → Notícias).
// Uma notícia pode ir para o blog de um website (publicar_blog) e/ou para a área do cliente.
const express = require('express');
const pool = require('../../config/db');
const { CANAIS_NOTICIA } = require('../../config/rotulos');

const router = express.Router();
const POR_PAGINA = 30;

router.get('/noticias', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const conta = parseInt(req.query.conta, 10) || null;
  const website = parseInt(req.query.website, 10) || null;
  const canal = CANAIS_NOTICIA.some((c) => c.id === req.query.canal) ? req.query.canal : '';
  const pag = Math.max(parseInt(req.query.pag, 10) || 1, 1);

  const where = [];
  const params = [];
  if (q) {
    const like = `%${q}%`;
    if (/^\d+$/.test(q)) { where.push('(n.id = ? OR n.titulo LIKE ?)'); params.push(Number(q), like); }
    else { where.push('(n.titulo LIKE ? OR n.subtitulo LIKE ?)'); params.push(like, like); }
  }
  if (conta) { where.push('n.conta = ?'); params.push(conta); }
  if (website) { where.push('n.website = ?'); params.push(website); }
  if (canal === 'blog') where.push('n.publicar_blog = 1');
  if (canal === 'areacliente') where.push('n.publicar_areacliente = 1');
  if (canal === 'nenhum') where.push('COALESCE(n.publicar_blog, 0) <> 1 AND COALESCE(n.publicar_areacliente, 0) <> 1');
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM ferramenta_noticias n
    LEFT JOIN contas c ON c.id = n.conta
    LEFT JOIN websites w ON w.id = n.website
    LEFT JOIN ferramenta_noticias_categorias cat ON cat.id = n.categoria`;

  const [[[{ total }]], [noticias], [contas], [websites]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total ${from} ${sqlWhere}`, params),
    pool.query(
      `SELECT n.id, n.titulo, n.subtitulo, n.foto, n.data_cadastro, n.publicar_blog, n.publicar_areacliente,
              n.conta, c.nome AS conta_nome, n.website, w.nome AS website_nome, cat.nome AS categoria_nome
       ${from} ${sqlWhere}
       ORDER BY n.data_cadastro DESC
       LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pag - 1) * POR_PAGINA]
    ),
    pool.query('SELECT DISTINCT c.id, c.nome FROM contas c JOIN ferramenta_noticias n ON n.conta = c.id ORDER BY c.nome'),
    pool.query('SELECT id, nome, conta FROM websites ORDER BY nome'),
  ]);

  res.render('noticias/listar', {
    pagina: 'noticias',
    titulo: 'Notícias e blog',
    noticias,
    contas,
    websites,
    opcoesCanal: CANAIS_NOTICIA,
    filtros: { q, conta, website, canal },
    paginacao: { pag, total: Number(total), paginas: Math.max(Math.ceil(Number(total) / POR_PAGINA), 1) },
  });
});

module.exports = router;
