// Garante as tabelas da cobrança Vindi (vindi_config, vindi_assinaturas, vindi_cobrancas) na subida do app.
// O DDL é o MESMO de bigcrm-painel/migrations/20261208_vindi.sql (copiado em migrations/): todos os comandos são
// idempotentes (CREATE TABLE IF NOT EXISTS, INSERT IGNORE), então quem subir primeiro cria e o outro não muda nada.
// Existe aqui para o backoffice poder cadastrar a Vindi ANTES de o painel entrar no ar. Só cria tabelas novas:
// nenhuma tabela compartilhada existente é alterada.
const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function garantirTabelasVindi() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'migrations', '20261208_vindi.sql'), 'utf8')
    .split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  for (const cmd of sql.split(';').map((c) => c.trim()).filter(Boolean)) await pool.query(cmd);
}

module.exports = { garantirTabelasVindi };
