// Detalhe de uma notícia / post de blog (leitura): dados, foto e o texto como foi publicado.
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();

router.get('/noticias/:id', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const [[noticia]] = await pool.query(
    `SELECT n.id, n.titulo, n.subtitulo, n.noticia, n.foto, n.data_cadastro, n.publicar_blog, n.publicar_areacliente,
            n.conta, c.nome AS conta_nome, n.website, w.nome AS website_nome, w.url_dominio,
            cat.nome AS categoria_nome, u.nome AS usuario_nome
     FROM ferramenta_noticias n
     LEFT JOIN contas c ON c.id = n.conta
     LEFT JOIN websites w ON w.id = n.website
     LEFT JOIN ferramenta_noticias_categorias cat ON cat.id = n.categoria
     LEFT JOIN usuarios u ON u.id = n.usuario_cadastro
     WHERE n.id = ?`,
    [id]
  );
  if (!noticia) return next();

  res.render('noticias/detalhe', {
    pagina: 'noticias',
    titulo: noticia.titulo || `Notícia #${noticia.id}`,
    noticia,
  });
});

module.exports = router;
