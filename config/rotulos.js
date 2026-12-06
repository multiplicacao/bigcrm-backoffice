// Rótulos dos códigos gravados pelo bigcrm-painel (os mesmos que ele mostra nas telas dele).
// Ficam aqui, num lugar só, para listas, filtros e detalhes dizerem a mesma coisa.

// usuarios.perfil
const PERFIS = [
  { id: 'gestor', nome: 'Gestor' },
  { id: 'lider', nome: 'Líder' },
  { id: 'vendedor', nome: 'Vendedor' },
];

// usuarios.status: 1 ativo; -1 é a exclusão lógica do painel (some das telas dele).
const STATUS_USUARIO = [
  { id: 1, nome: 'Ativo', badge: 'badge-success' },
  { id: -1, nome: 'Excluído', badge: 'badge-muted' },
];

// clientes.status
const STATUS_CLIENTE = [
  { id: 1, nome: 'Ativo', badge: 'badge-success' },
  { id: 0, nome: 'Inativo', badge: 'badge-muted' },
];

// projetos.status (getStatusInfo() do painel; desconhecido conta como "Não iniciado")
const STATUS_PROJETO = [
  { id: 0, nome: 'Cancelado', badge: 'badge-danger' },
  { id: 1, nome: 'Não iniciado', badge: 'badge-muted' },
  { id: 2, nome: 'Em andamento', badge: 'badge-info' },
  { id: 3, nome: 'Concluído', badge: 'badge-success' },
];

function rotulo(lista, valor, padrao) {
  const v = typeof lista[0].id === 'number' && valor !== null && valor !== undefined ? Number(valor) : valor;
  return lista.find((x) => x.id === v) || padrao || { id: valor, nome: valor === null || valor === undefined ? '—' : String(valor), badge: 'badge-muted' };
}

const perfil = (v) => rotulo(PERFIS, v);
const statusUsuario = (v) => rotulo(STATUS_USUARIO, v, { id: v, nome: `Status ${v}`, badge: 'badge-muted' });
const statusCliente = (v) => rotulo(STATUS_CLIENTE, v);
const statusProjeto = (v) => rotulo(STATUS_PROJETO, v, STATUS_PROJETO[1]);

// tarefas: realizada = 1 concluída; senão pendente, e atrasada se a data planejada já passou.
function situacaoTarefa(t) {
  if (Number(t.realizada) === 1) return { nome: 'Concluída', badge: 'badge-success' };
  if (t.data_planejada && new Date(t.data_planejada) < new Date()) return { nome: 'Atrasada', badge: 'badge-danger' };
  return { nome: 'Pendente', badge: 'badge-warning' };
}

module.exports = {
  PERFIS, STATUS_USUARIO, STATUS_CLIENTE, STATUS_PROJETO,
  perfil, statusUsuario, statusCliente, statusProjeto, situacaoTarefa,
};
