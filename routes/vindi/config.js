// Configuração da Vindi (ação pontual sobre uma linha única, vindi_config id = 1): ambiente, tokens, segredo do
// webhook e dias de tolerância. Os tokens são gravados CIFRADOS (config/criptoFinanceiro.js) e nunca voltam para a
// tela: ela só mostra a versão mascarada. O painel lê esta mesma linha para cobrar.
const crypto = require('crypto');
const express = require('express');
const pool = require('../../config/db');
const { cifraDisponivel, cifrar, decifrar, mascararToken } = require('../../config/criptoFinanceiro');

const router = express.Router();
const AMBIENTES = ['sandbox', 'producao'];

function mascarado(cifrado) {
  if (!cifrado) return '';
  try { return mascararToken(decifrar(cifrado)); } catch { return '(ilegível: chave diferente da usada na gravação)'; }
}

async function carregar() {
  const [[c]] = await pool.query(
    `SELECT ambiente, token_account_cifrado, reseller_token_cifrado, webhook_secret_cifrado, dias_tolerancia,
            atualizado_em, atualizado_por FROM vindi_config WHERE id = 1`
  );
  let segredo = '';
  if (c.webhook_secret_cifrado && cifraDisponivel()) { try { segredo = decifrar(c.webhook_secret_cifrado); } catch { segredo = ''; } }
  const base = process.env.VINDI_WEBHOOK_URL || '';
  return {
    ambiente: c.ambiente,
    diasTolerancia: c.dias_tolerancia,
    tokenAccount: mascarado(c.token_account_cifrado),
    resellerToken: mascarado(c.reseller_token_cifrado),
    temSegredo: Boolean(c.webhook_secret_cifrado),
    urlWebhook: base && segredo ? `${base}?s=${encodeURIComponent(segredo)}` : '',
    urlWebhookBase: base,
    atualizadoEm: c.atualizado_em,
    atualizadoPor: c.atualizado_por,
    cifraOk: cifraDisponivel(),
  };
}

router.get('/vindi', async (req, res) => {
  res.render('vindi/config', { pagina: 'vindi', titulo: 'Cobrança Vindi', cfg: await carregar() });
});

// Campo de token vazio = manter o que está gravado; preenchido = substituir.
router.put('/vindi', async (req, res) => {
  if (!cifraDisponivel()) return res.status(422).json({ erro: 'VINDI_SECRETS_KEY não está configurada neste servidor (64 caracteres hex, a mesma do painel).' });
  const erros = {};
  const ambiente = String(req.body.ambiente || '');
  if (!AMBIENTES.includes(ambiente)) erros.ambiente = 'Escolha sandbox ou produção.';
  const dias = Number(req.body.dias_tolerancia);
  if (!Number.isInteger(dias) || dias < 0 || dias > 30) erros.dias_tolerancia = 'Número inteiro entre 0 e 30.';
  const tokenAccount = String(req.body.token_account || '').trim();
  const resellerToken = String(req.body.reseller_token || '').trim();
  if (tokenAccount.length > 200) erros.token_account = 'Token longo demais.';
  if (resellerToken.length > 200) erros.reseller_token = 'Token longo demais.';
  if (Object.keys(erros).length) return res.status(422).json({ erro: 'Corrija os campos destacados.', erros });

  const sets = ['ambiente = ?', 'dias_tolerancia = ?', 'atualizado_por = ?'];
  const params = [ambiente, dias, String(req.session.admin?.email || req.session.admin?.nome || 'backoffice').slice(0, 120)];
  if (tokenAccount) { sets.push('token_account_cifrado = ?'); params.push(cifrar(tokenAccount)); }
  if (resellerToken) { sets.push('reseller_token_cifrado = ?'); params.push(cifrar(resellerToken)); }
  if (req.body.gerar_segredo) { sets.push('webhook_secret_cifrado = ?'); params.push(cifrar(crypto.randomBytes(24).toString('hex'))); }
  await pool.query(`UPDATE vindi_config SET ${sets.join(', ')} WHERE id = 1`, params);
  res.json({ cfg: await carregar() });
});

module.exports = router;
