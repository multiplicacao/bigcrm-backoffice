// Detalhe da conta (rota própria): dashboard (indicadores, negócios, últimos logins, créditos e custo
// da IA), dados, cadastro pelo site, usuários, projetos e clientes; edição de plano e status (ativar
// uma conta 'pendente' libera o login no painel) e da cobrança Vindi (assinatura: vencimento e situação).
const express = require('express');
const pool = require('../../config/db');
const { STATUS_CONTA } = require('../../config/rotulos');

const router = express.Router();
const LIMITE_LISTA = 50;
const DIAS_RECENTES = 30;
const LIMITE_LOGINS = 10;
const LIMITE_USOS_IA = 5;

// Tabelas criadas por migrations do painel (usuarios_acessos, ia_uso): enquanto o painel com elas
// não subir, a consulta devolve `padrao` e o card mostra o aviso, em vez de derrubar a página.
async function consultaOpcional(sql, params, padrao) {
  try {
    const [linhas] = await pool.query(sql, params);
    return { linhas, existe: true };
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return { linhas: padrao, existe: false };
    throw err;
  }
}

// Dashboard da conta: contagens por módulo do painel, negócios, logins e uso da API do Claude.
async function carregarPainel(id) {
  const sitesDaConta = 'SELECT id FROM websites WHERE conta = ?';
  const [[[contagens]], [[negocios]], logins, usoIa, ultimosUsosIa] = await Promise.all([
    pool.query(
      `SELECT (SELECT COUNT(*) FROM crm_funis WHERE conta = ?) AS funis,
              (SELECT COUNT(*) FROM crm_funis WHERE conta = ? AND status = 1) AS funis_ativos,
              (SELECT COUNT(*) FROM crm_leads WHERE conta = ?) AS leads,
              (SELECT COUNT(*) FROM crm_leads WHERE conta = ? AND data_cadastro >= NOW() - INTERVAL ? DAY) AS leads_recentes,
              (SELECT COUNT(*) FROM websites WHERE conta = ?) AS websites,
              (SELECT COUNT(*) FROM ferramenta_paginas WHERE conta = ?) AS paginas,
              (SELECT COUNT(*) FROM websites_paginas WHERE website IN (${sitesDaConta})) AS paginas_sites,
              (SELECT COUNT(*) FROM ferramenta_noticias WHERE conta = ?) AS noticias,
              (SELECT COUNT(*) FROM websites_visitas WHERE website IN (${sitesDaConta})) AS acessos,
              (SELECT COUNT(*) FROM websites_visitas WHERE website IN (${sitesDaConta}) AND data_visita >= NOW() - INTERVAL ? DAY) AS acessos_recentes,
              (SELECT creditos FROM contas WHERE id = ?) AS creditos`,
      [id, id, id, id, DIAS_RECENTES, id, id, id, id, id, id, DIAS_RECENTES, id]
    ),
    // crm_negocios.status: 0 em aberto, 1 ganho, 2 perdido. `valor` somado como decimal.
    pool.query(
      `SELECT SUM(status = 1) AS ganhos,
              COALESCE(SUM(CASE WHEN status = 1 THEN CAST(valor AS DECIMAL(15,2)) END), 0) AS valor_ganho,
              SUM(status = 1 AND negocio_ganho_data >= DATE_FORMAT(NOW(), '%Y-%m-01')) AS ganhos_mes,
              COALESCE(SUM(CASE WHEN status = 1 AND negocio_ganho_data >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN CAST(valor AS DECIMAL(15,2)) END), 0) AS valor_ganho_mes,
              SUM(COALESCE(status, 0) = 0) AS abertos,
              COALESCE(SUM(CASE WHEN COALESCE(status, 0) = 0 THEN CAST(valor AS DECIMAL(15,2)) END), 0) AS valor_aberto,
              SUM(status = 2) AS perdidos
       FROM crm_negocios WHERE conta = ?`,
      [id]
    ),
    consultaOpcional(
      `SELECT a.data_acesso, a.ip, a.navegador, a.sistema_operacional, a.dispositivo, u.id AS usuario, u.nome, u.email
       FROM usuarios_acessos a LEFT JOIN usuarios u ON u.id = a.usuario
       WHERE a.conta = ? ORDER BY a.data_acesso DESC LIMIT ?`,
      [id, LIMITE_LOGINS], []
    ),
    consultaOpcional(
      `SELECT COUNT(*) AS usos, COALESCE(SUM(creditos), 0) AS creditos, COALESCE(SUM(custo_usd), 0) AS custo,
              COALESCE(SUM(CASE WHEN data_cadastro >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN custo_usd END), 0) AS custo_mes,
              COALESCE(SUM(CASE WHEN data_cadastro >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN creditos END), 0) AS creditos_mes,
              COALESCE(SUM(input_tokens + cache_creation_input_tokens + cache_read_input_tokens), 0) AS tokens_entrada,
              COALESCE(SUM(output_tokens), 0) AS tokens_saida
       FROM ia_uso WHERE conta = ?`,
      [id], [{}]
    ),
    consultaOpcional(
      `SELECT i.data_cadastro, i.recurso, i.modelo, i.custo_usd, i.creditos, i.stop_reason, u.nome AS usuario_nome
       FROM ia_uso i LEFT JOIN usuarios u ON u.id = i.usuario
       WHERE i.conta = ? ORDER BY i.data_cadastro DESC LIMIT ?`,
      [id, LIMITE_USOS_IA], []
    ),
  ]);

  return {
    contagens,
    negocios,
    logins: { lista: logins.linhas, existe: logins.existe },
    ia: { ...usoIa.linhas[0], ultimos: ultimosUsosIa.linhas, existe: usoIa.existe },
    diasRecentes: DIAS_RECENTES,
  };
}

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

  const [cadastro, painel, cobranca] = await Promise.all([carregarCadastro(id), carregarPainel(id), carregarCobranca(id)]);
  return { conta, usuarios, projetos, clientes, totais, planos, cadastro, painel, cobranca };
}

// Cobrança Vindi da conta (vindi_assinaturas / vindi_cobrancas, criadas pelo painel ou por config/vindiTabelas.js).
// Sem linha de assinatura = conta ainda fora da cobrança: o painel nunca a bloqueia.
async function carregarCobranca(id) {
  try {
    const [[assinatura]] = await pool.query(
      `SELECT status, forma_pagamento, card_bandeira, card_final4, proxima_cobranca_em, ultima_cobranca_em, ultimo_erro,
              DATEDIFF(proxima_cobranca_em, CURDATE()) AS dias
       FROM vindi_assinaturas WHERE conta_id = ?`,
      [id]
    );
    const [cobrancas] = await pool.query(
      `SELECT id, vencimento, valor, forma_pagamento, status, tentativa, pago_em, erro, criado_em
       FROM vindi_cobrancas WHERE conta_id = ? ORDER BY id DESC LIMIT 10`,
      [id]
    );
    const [[{ tolerancia }]] = await pool.query('SELECT dias_tolerancia AS tolerancia FROM vindi_config WHERE id = 1');
    return { assinatura: assinatura || null, cobrancas, tolerancia: tolerancia ?? 2 };
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return null;
    throw err;
  }
}

// Dados do cadastro feito pelo site (contas_cadastros, criada pelo bigcrm-painel). Conta antiga ou
// tabela ainda não criada no banco: sem card de cadastro.
async function carregarCadastro(id) {
  try {
    const [[cadastro]] = await pool.query(
      `SELECT nome, email, telefone, empresa, site, plano, plano_valor, servicos, \`lead\`, data_cadastro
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

// Cobrança da conta: define o vencimento (situação 'ativa'), isenta ou tira da cobrança ('cancelada').
// Só abre/atualiza a linha de vindi_assinaturas; quem cobra é o painel. Por segurança, não aceita vencimento
// já passado além da tolerância (a conta seria bloqueada na hora).
router.post('/contas/:id/cobranca', async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return next();
  const dados = await carregar(id);
  if (!dados) return next();
  if (!dados.cobranca) return renderizar(res.status(400), dados, { erro: 'As tabelas da cobrança Vindi ainda não existem no banco.' });

  const situacao = String(req.body.situacao || '');
  if (!['ativa', 'isenta', 'cancelada'].includes(situacao)) return renderizar(res.status(400), dados, { erro: 'Escolha a situação da cobrança.' });

  let vencimento = null;
  if (situacao === 'ativa') {
    vencimento = String(req.body.vencimento || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vencimento) || Number.isNaN(new Date(vencimento).getTime())) return renderizar(res.status(400), dados, { erro: 'Informe a data do próximo vencimento.' });
    const [[{ dias }]] = await pool.query('SELECT DATEDIFF(?, CURDATE()) AS dias', [vencimento]);
    if (dias < -dados.cobranca.tolerancia) {
      return renderizar(res.status(400), dados, { erro: `Esse vencimento já passou da tolerância (${dados.cobranca.tolerancia} dia(s)): a conta seria bloqueada agora. Escolha uma data de hoje em diante, ou dos últimos ${dados.cobranca.tolerancia} dia(s).` });
    }
  }
  const dataVenc = vencimento || null;
  await pool.query(
    `INSERT INTO vindi_assinaturas (conta_id, forma_pagamento, status, dia_vencimento, proxima_cobranca_em)
     VALUES (?, 'indefinida', ?, DAY(COALESCE(?, CURDATE())), COALESCE(?, CURDATE()))
     ON DUPLICATE KEY UPDATE status = VALUES(status), tentativas_ciclo_atual = 0,
       dia_vencimento = IF(? IS NULL, dia_vencimento, VALUES(dia_vencimento)),
       proxima_cobranca_em = IF(? IS NULL, proxima_cobranca_em, VALUES(proxima_cobranca_em))`,
    [id, situacao, dataVenc, dataVenc, dataVenc, dataVenc]
  );
  // Mantém o espelho de contas.plano_expirar (o painel faz o mesmo ao aprovar um pagamento) e, se a conta estava
  // bloqueada por falta de pagamento, a reativa quando a nova situação a deixa em dia ou isenta.
  if (situacao === 'ativa') await pool.query('UPDATE contas SET plano_expirar = ? WHERE id = ?', [vencimento, id]);
  if (situacao !== 'cancelada') await pool.query("UPDATE contas SET status = 'ativo' WHERE id = ? AND status = 'inadimplente'", [id]);
  res.redirect(`/contas/${id}?salvo=1`);
});

module.exports = router;
