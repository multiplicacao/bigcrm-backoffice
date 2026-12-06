// Sessões ativas (leitura + ação pontual): lê backoffice_sessoes (tabela do express-mysql-session)
// e permite encerrar a sessão de outro login (DELETE /sessoes/:ref, JSON).
//
// O session_id é a credencial do cookie: ele nunca vai para a página. Cada sessão é identificada
// por `ref`, um trecho do SHA-256 do id, e o DELETE procura a sessão pelo mesmo cálculo.
const crypto = require('crypto');
const express = require('express');
const pool = require('../../config/db');

const router = express.Router();

const refDe = (sessionId) => crypto.createHash('sha256').update(sessionId).digest('hex').slice(0, 24);

// Resumo legível do user-agent (navegador + sistema), sem biblioteca.
function resumirNavegador(ua) {
  if (!ua) return '—';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const so = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return so ? `${nav} · ${so}` : nav;
}

async function sessoesAtivas() {
  let rows;
  try {
    [rows] = await pool.query(
      'SELECT session_id, expires, data FROM backoffice_sessoes WHERE expires > UNIX_TIMESTAMP() ORDER BY expires DESC'
    );
  } catch (err) {
    // A tabela é criada pelo store na subida do app; antes disso, simplesmente não há sessões.
    if (err.code === 'ER_NO_SUCH_TABLE') return [];
    throw err;
  }
  const lista = [];
  for (const r of rows) {
    let d;
    try { d = JSON.parse(r.data); } catch { continue; }
    if (!d || !d.admin) continue; // sessão sem login (não deveria existir: saveUninitialized = false)
    lista.push({ sessionId: r.session_id, expires: Number(r.expires), dados: d });
  }
  return lista;
}

router.get('/sessoes', async (req, res) => {
  const sessoes = (await sessoesAtivas()).map((s) => ({
    ref: refDe(s.sessionId),
    atual: s.sessionId === req.sessionID,
    admin: s.dados.admin,
    ip: s.dados.ip || null,
    navegador: resumirNavegador(s.dados.navegador),
    navegadorCompleto: s.dados.navegador || '',
    inicio: s.dados.inicio || null,
    expira: new Date(s.expires * 1000).toISOString(),
  }));
  res.render('sessoes/listar', { pagina: 'sessoes', titulo: 'Sessões ativas', sessoes });
});

router.delete('/sessoes/:ref', async (req, res) => {
  const ref = String(req.params.ref || '');
  if (!/^[0-9a-f]{24}$/.test(ref)) return res.status(404).json({ erro: 'Sessão não encontrada.' });

  const alvo = (await sessoesAtivas()).find((s) => refDe(s.sessionId) === ref);
  if (!alvo) return res.status(404).json({ erro: 'Sessão não encontrada ou já expirada.' });
  if (alvo.sessionId === req.sessionID) return res.status(409).json({ erro: 'Esta é a sua sessão atual. Use "Sair" para encerrá-la.' });

  await pool.query('DELETE FROM backoffice_sessoes WHERE session_id = ?', [alvo.sessionId]);
  res.json({ ok: true });
});

module.exports = router;
