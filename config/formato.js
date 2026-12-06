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

module.exports = { data, dataHora, moeda, jsonSeguro };
