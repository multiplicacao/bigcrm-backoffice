// Formatação usada pelas views (registrada em app.locals no app.js).

function data(valor) {
  if (!valor) return '—';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR');
}

function dataHora(valor) {
  if (!valor) return '—';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function moeda(valor) {
  const n = Number(valor);
  if (valor === null || valor === undefined || valor === '' || Number.isNaN(n)) return '—';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// JSON para embutir em <script>: escapa "<" para que "</script>" no dado não feche a tag.
function jsonSeguro(valor) {
  return JSON.stringify(valor === undefined ? null : valor).replace(/</g, '\\u003c');
}

// URL gravada pelas contas (domínio de website, foto): só http/https, normalizada pelo URL
// (que codifica aspas e < >), para poder ir num href/src sem virar javascript: ou quebrar o atributo.
function urlSegura(valor) {
  const texto = String(valor || '').trim();
  if (!texto) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

// Tamanho em bytes legível (conteúdo das páginas dos websites).
function tamanho(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} KB`;
  return `${(n / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

module.exports = { data, dataHora, moeda, jsonSeguro, urlSegura, tamanho };
