// Menu do BackOffice: fonte única para a sidebar, o caminho no topo e o rótulo da faixa hero.
// `slug` é o valor de `pagina` que cada rota passa para a view.
const GRUPOS = [
  {
    titulo: 'Visão geral',
    itens: [{ slug: 'dashboard', rotulo: 'Dashboard', href: '/dashboard', icone: 'layout-dashboard' }],
  },
  {
    titulo: 'Clientes Big CRM',
    itens: [
      { slug: 'contas', rotulo: 'Contas', href: '/contas', icone: 'building-2' },
      { slug: 'usuarios', rotulo: 'Usuários', href: '/usuarios', icone: 'users' },
      { slug: 'clientes', rotulo: 'Clientes das contas', href: '/clientes', icone: 'contact' },
      { slug: 'projetos', rotulo: 'Projetos', href: '/projetos', icone: 'folder' },
      { slug: 'tarefas', rotulo: 'Tarefas', href: '/tarefas', icone: 'check-square' },
    ],
  },
  {
    titulo: 'Financeiro',
    itens: [
      { slug: 'planos', rotulo: 'Planos', href: '/planos', icone: 'package' },
      { slug: 'pagamentos', rotulo: 'Pagamentos', href: '/pagamentos', icone: 'card' },
      { slug: 'vindi', rotulo: 'Cobrança Vindi', href: '/vindi', icone: 'landmark' },
    ],
  },
  {
    titulo: 'Conteúdo',
    itens: [
      { slug: 'websites', rotulo: 'Websites', href: '/websites', icone: 'globe' },
      { slug: 'noticias', rotulo: 'Notícias e blog', href: '/noticias', icone: 'newspaper' },
      { slug: 'paginas-modelos', rotulo: 'Modelos de páginas', href: '/paginas-modelos', icone: 'layout' },
    ],
  },
  {
    titulo: 'Suporte',
    itens: [
      { slug: 'sac', rotulo: 'Chamados', href: '/sac', icone: 'headphones' },
      { slug: 'sac-situacoes', rotulo: 'Situações', href: '/sac/situacoes', icone: 'tag' },
    ],
  },
  {
    titulo: 'Administração',
    itens: [
      { slug: 'administradores', rotulo: 'Administradores', href: '/administradores', icone: 'shield' },
      { slug: 'acessos', rotulo: 'Acessos', href: '/acessos', icone: 'history' },
      { slug: 'sessoes', rotulo: 'Sessões ativas', href: '/sessoes', icone: 'monitor' },
    ],
  },
];

// Título do grupo de uma página (aparece no topo e acima do título na faixa hero).
function grupoDe(slug) {
  const g = GRUPOS.find((grupo) => grupo.itens.some((i) => i.slug === slug));
  return g ? g.titulo : 'BackOffice';
}

module.exports = { GRUPOS, grupoDe };
