// Criptografia dos segredos da Vindi em repouso (AES-256-GCM). Porta CommonJS de config/criptoFinanceiro.js do
// bigcrm-painel: o formato é o mesmo (`v1:` + base64 de iv|tag|dados) e a chave (VINDI_SECRETS_KEY, 64 hex) tem de
// ser IGUAL nos dois apps. O backoffice grava os tokens; o painel lê. Sem a chave, nada é lido nem gravado.
const crypto = require('crypto');

const VERSAO = 'v1';

function chave() {
  const hex = process.env.VINDI_SECRETS_KEY || '';
  return /^[0-9a-fA-F]{64}$/.test(hex) ? Buffer.from(hex, 'hex') : null;
}

const cifraDisponivel = () => chave() !== null;

function cifrar(texto) {
  const k = chave();
  if (!k) throw new Error('VINDI_SECRETS_KEY ausente ou inválida (esperado: 64 caracteres hex)');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const enc = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return `${VERSAO}:${Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64')}`;
}

function decifrar(valor) {
  const k = chave();
  if (!k) throw new Error('VINDI_SECRETS_KEY ausente ou inválida');
  const [versao, corpo] = String(valor).split(':');
  if (versao !== VERSAO || !corpo) throw new Error('formato de dado cifrado desconhecido');
  const buf = Buffer.from(corpo, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', k, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8');
}

/** Mantém o 1º caractere e os 4 últimos; só para tela, nunca para decidir nada. */
function mascararToken(valor) {
  const v = String(valor || '');
  if (v.length <= 5) return v ? `${v[0]}${'*'.repeat(Math.max(0, v.length - 1))}` : '';
  return `${v[0]}${'*'.repeat(v.length - 5)}${v.slice(-4)}`;
}

module.exports = { cifraDisponivel, cifrar, decifrar, mascararToken };
