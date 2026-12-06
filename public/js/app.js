// JS compartilhado por todas as telas (carregado antes do Alpine, no header).

// Chamada JSON aos endpoints dos modais/ações. Sempre resolve: { ok, status, dados }.
window.api = async function api(url, { method = 'GET', body } = {}) {
  try {
    const resp = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (resp.status === 401) {
      window.location.href = '/login';
      return { ok: false, status: 401, dados: {} };
    }
    const dados = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, dados };
  } catch (e) {
    return { ok: false, status: 0, dados: { erro: 'Sem conexão com o servidor.' } };
  }
};

// Formatação no navegador (mesmas regras de config/formato.js).
window.fmt = {
  data(v) { return v ? new Date(v).toLocaleDateString('pt-BR') : '—'; },
  dataHora(v) {
    if (!v) return '—';
    const d = new Date(v);
    return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  },
  moeda(v) {
    const n = Number(v);
    return v === null || v === undefined || v === '' || Number.isNaN(n) ? '—' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  },
};

document.addEventListener('alpine:init', () => {
  // Toast global: $store.toast.ok('Salvo!') / $store.toast.erro('Falhou').
  window.Alpine.store('toast', {
    itens: [],
    seq: 0,
    mostrar(mensagem, tipo) {
      this.itens.push({ id: ++this.seq, mensagem, tipo, visivel: true });
      const t = this.itens[this.itens.length - 1]; // item reativo (proxy da store)
      setTimeout(() => { t.visivel = false; }, 3500);
      setTimeout(() => { this.itens = this.itens.filter((x) => x.id !== t.id); }, 3800);
    },
    ok(m) { this.mostrar(m, 'ok'); },
    erro(m) { this.mostrar(m, 'erro'); },
  });
});
