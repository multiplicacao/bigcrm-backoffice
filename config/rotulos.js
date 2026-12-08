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

// contas.status (texto). 'pendente' = criada pelo cadastro do site (www.bigcrm.app.br/cadastro) e ainda sem a
// primeira mensalidade paga: o painel só abre /pagamento (vira 'ativo' sozinho quando a Vindi aprova).
// 'inadimplente' = passou da tolerância sem pagar: também só /pagamento. 'inativo' = desativada à mão.
// Qualquer outro valor desconhecido conta como inativo.
const STATUS_CONTA = [
  { id: 'ativo', nome: 'Ativo', badge: 'badge-success' },
  { id: 'pendente', nome: 'Pendente', badge: 'badge-warning' },
  { id: 'inadimplente', nome: 'Inadimplente', badge: 'badge-danger' },
  { id: 'inativo', nome: 'Inativo', badge: 'badge-danger' },
];

// Plano e serviços escolhidos no cadastro do site (contas_cadastros.plano / .servicos).
const PLANOS_SITE = { starter: 'Starter', business: 'Business', enterprise: 'Enterprise' };
const SERVICOS_SITE = { consultoria: 'Consultoria de Implementação', website: 'Criação e Implementação de Website' };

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

// websites.status e websites_paginas.status: o painel grava 1 (ativo) ou 0 (inativo).
const STATUS_WEBSITE = [
  { id: 1, nome: 'Ativo', badge: 'badge-success' },
  { id: 0, nome: 'Inativo', badge: 'badge-muted' },
];

// ferramenta_noticias: onde a notícia aparece (publicar_blog / publicar_areacliente = 1).
const CANAIS_NOTICIA = [
  { id: 'blog', nome: 'Blog do website' },
  { id: 'areacliente', nome: 'Área do cliente' },
  { id: 'nenhum', nome: 'Não publicada' },
];

function rotulo(lista, valor, padrao) {
  const v = typeof lista[0].id === 'number' && valor !== null && valor !== undefined ? Number(valor) : valor;
  return lista.find((x) => x.id === v) || padrao || { id: valor, nome: valor === null || valor === undefined ? '—' : String(valor), badge: 'badge-muted' };
}

const perfil = (v) => rotulo(PERFIS, v);
const statusUsuario = (v) => rotulo(STATUS_USUARIO, v, { id: v, nome: `Status ${v}`, badge: 'badge-muted' });
const statusConta = (v) => rotulo(STATUS_CONTA, v, STATUS_CONTA.find((s) => s.id === 'inativo'));
const statusCliente = (v) => rotulo(STATUS_CLIENTE, v);
const statusProjeto = (v) => rotulo(STATUS_PROJETO, v, STATUS_PROJETO[1]);
// Qualquer valor diferente de 1 é inativo, como no painel (w.status === 1 ? 'Ativo' : 'Inativo').
const statusWebsite = (v) => (Number(v) === 1 ? STATUS_WEBSITE[0] : STATUS_WEBSITE[1]);

// tarefas: realizada = 1 concluída; senão pendente, e atrasada se a data planejada já passou.
function situacaoTarefa(t) {
  if (Number(t.realizada) === 1) return { nome: 'Concluída', badge: 'badge-success' };
  if (t.data_planejada && new Date(t.data_planejada) < new Date()) return { nome: 'Atrasada', badge: 'badge-danger' };
  return { nome: 'Pendente', badge: 'badge-warning' };
}

module.exports = {
  PERFIS, STATUS_USUARIO, STATUS_CONTA, STATUS_CLIENTE, STATUS_PROJETO, STATUS_WEBSITE, CANAIS_NOTICIA, PLANOS_SITE, SERVICOS_SITE,
  perfil, statusUsuario, statusConta, statusCliente, statusProjeto, statusWebsite, situacaoTarefa,
};
