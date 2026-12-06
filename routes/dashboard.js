// Dashboard (leitura): totais gerais do Big CRM e as contas mais recentes.
const express = require('express');
const pool = require('../config/db');

const router = express.Router();

router.get('/', (req, res) => res.redirect('/dashboard'));

router.get('/dashboard', async (req, res) => {
  const [[totais]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM contas) AS contas,
      (SELECT COUNT(*) FROM usuarios WHERE status <> -1) AS usuarios,
      (SELECT COUNT(*) FROM projetos) AS projetos,
      (SELECT COUNT(*) FROM tarefas) AS tarefas,
      (SELECT COUNT(*) FROM sac_chamados WHERE situacao IS NULL OR situacao <> 2) AS chamadosAbertos
  `);

  const [recentes] = await pool.query(`
    SELECT c.id, c.nome, c.data_cadastro, c.status, p.nome AS plano_nome
    FROM contas c
    LEFT JOIN contas_planos p ON p.id = c.plano
    ORDER BY c.data_cadastro DESC
    LIMIT 10
  `);

  res.render('dashboard/index', { pagina: 'dashboard', titulo: 'Dashboard', totais, recentes });
});

module.exports = router;
