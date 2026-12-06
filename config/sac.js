// Situações dos chamados do SAC (sac_chamados.situacao).
//
// Os rótulos vêm da tabela sac_chamados_situacoes (cadastro em /sac/situacoes), com três regras fixas:
// - 0 / NULL = "Aberto": o painel abre o chamado sem situação e o id da tabela é AUTO_INCREMENT
//   (nunca 0), então essa situação não fica na tabela e não é editável.
// - 1 = "Em andamento" e 2 = "Fechado" existem mesmo com a tabela vazia (padrão abaixo). Podem ser
//   renomeadas (a edição grava a linha com o id fixo), mas não excluídas: o painel grava 2 ao
//   finalizar o chamado com nota, e o BackOffice bloqueia resposta em chamado com situação 2.
// - Situações novas recebem id 3 em diante.
const pool = require('./db');

const ABERTO = 0;
const FECHADO = 2;
const PROTEGIDAS = [1, 2];
const PADRAO = { 1: 'Em andamento', 2: 'Fechado' };

function badgeDe(id) {
  if (id === ABERTO) return 'badge-warning';
  if (id === 1) return 'badge-info';
  if (id === FECHADO) return 'badge-success';
  return 'badge-muted';
}

// Lista completa, ordenada por id: [{ id, nome, badge, fixa?, protegida?, gravada }]
async function carregarSituacoes() {
  const [rows] = await pool.query('SELECT id, nome FROM sac_chamados_situacoes ORDER BY id');
  const lista = [{ id: ABERTO, nome: 'Aberto', badge: badgeDe(ABERTO), fixa: true, gravada: false }];
  const gravadas = new Set(rows.map((r) => Number(r.id)));
  for (const id of PROTEGIDAS) {
    if (!gravadas.has(id)) lista.push({ id, nome: PADRAO[id], badge: badgeDe(id), protegida: true, gravada: false });
  }
  for (const r of rows) {
    const id = Number(r.id);
    lista.push({ id, nome: r.nome || `Situação ${id}`, badge: badgeDe(id), protegida: PROTEGIDAS.includes(id), gravada: true });
  }
  return lista.sort((a, b) => a.id - b.id);
}

function situacao(lista, valor) {
  const id = valor === null || valor === undefined ? ABERTO : Number(valor);
  return lista.find((s) => s.id === id) || { id, nome: `Situação ${id}`, badge: 'badge-muted' };
}

module.exports = { ABERTO, FECHADO, PROTEGIDAS, PADRAO, carregarSituacoes, situacao };
