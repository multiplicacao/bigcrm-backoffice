// Detalhe de um website (leitura): dados, páginas, posts do blog e resumo das visitas.
const express = require('express');
const pool = require('../../config/db');
const { statusWebsite } = require('../../config/rotulos');

const router = express.Router();
const DIAS_VISITAS = 30;
const LIMITE_POSTS = 20;
const LIMITE_RANKING = 10;

// HTML de uma página do site, para a prévia em modal. Fica fora do GET da página porque o
// conteúdo pode ter vários MB (imagens embutidas em base64).
router.get('/websites/:id/paginas/:paginaId', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const paginaId = parseInt(req.params.paginaId, 10);
  if (!id || !paginaId) return res.status(404).json({ erro: 'Página não encontrada' });
  const [[pagina]] = await pool.query(
    'SELECT id, nome, slug, conteudo FROM websites_paginas WHERE id = ? AND website = ?',
    [paginaId, id]
  );
  if (!pagina) return res.status(404).json({ erro: 'Página não encontrada' });
  res.json({ pagina });
});

router.get('/websites/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const [[website]] = await pool.query(
    `SELECT w.id, w.nome, w.titulo, w.descricao, w.url_dominio, w.status, w.data_cadastro,
            w.conta, c.nome AS conta_nome, u.nome AS usuario_nome
     FROM websites w LEFT JOIN contas c ON c.id = w.conta LEFT JOIN usuarios u ON u.id = w.usuario_cadastro
     WHERE w.id = ?`,
    [id]
  );
  if (!website) return next();

  const periodo = 'website = ? AND data_visita >= NOW() - INTERVAL ? DAY';
  const [[paginas], [posts], [[visitas]], [maisVistas], [referencias]] = await Promise.all([
    pool.query(
      `SELECT id, nome, slug, meta_title, meta_description, status, ordem, data_cadastro,
              LENGTH(conteudo) AS tamanho
       FROM websites_paginas WHERE website = ? ORDER BY ordem, id`,
      [id]
    ),
    pool.query(
      `SELECT n.id, n.titulo, n.data_cadastro, n.publicar_blog, cat.nome AS categoria_nome
       FROM ferramenta_noticias n LEFT JOIN ferramenta_noticias_categorias cat ON cat.id = n.categoria
       WHERE n.website = ? ORDER BY n.data_cadastro DESC LIMIT ?`,
      [id, LIMITE_POSTS]
    ),
    pool.query(
      `SELECT COUNT(*) AS visitas, COUNT(DISTINCT COALESCE(visitante, ip)) AS visitantes,
              COUNT(DISTINCT sessao) AS sessoes, MAX(data_visita) AS ultima
       FROM websites_visitas WHERE ${periodo}`,
      [id, DIAS_VISITAS]
    ),
    pool.query(
      `SELECT COALESCE(NULLIF(pagina_path, ''), '/') AS caminho, MAX(pagina_titulo) AS titulo, COUNT(*) AS total
       FROM websites_visitas WHERE ${periodo}
       GROUP BY caminho ORDER BY total DESC LIMIT ?`,
      [id, DIAS_VISITAS, LIMITE_RANKING]
    ),
    pool.query(
      `SELECT COALESCE(NULLIF(referer_dominio, ''), 'Acesso direto') AS origem, COUNT(*) AS total
       FROM websites_visitas WHERE ${periodo}
       GROUP BY origem ORDER BY total DESC LIMIT ?`,
      [id, DIAS_VISITAS, LIMITE_RANKING]
    ),
  ]);

  res.render('websites/detalhe', {
    pagina: 'websites',
    titulo: website.nome || `Website #${website.id}`,
    website: { ...website, st: statusWebsite(website.status) },
    paginas: paginas.map((p) => ({ ...p, st: statusWebsite(p.status) })),
    posts,
    visitas,
    maisVistas,
    referencias,
    diasVisitas: DIAS_VISITAS,
    limitePosts: LIMITE_POSTS,
  });
});

module.exports = router;
