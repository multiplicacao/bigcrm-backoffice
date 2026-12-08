# Mapa de navegação

## Inventário de telas

Planejado antes de qualquer rota, a partir do BackOffice antigo (`C:\Node\bigcrm-back`, `src/pages/backoffice/`). Classificação:
- **CRUD real**: lista uma entidade e cria/edita no banco.
- **Leitura**: exibe dado agregado ou listagem, sem formulário de escrita.
- **Ação pontual**: dispara uma operação.

| Tela | Rota | Classificação | Criar/editar | Arquivo de rota | View |
|---|---|---|---|---|---|
| Login | `/login` | Ação pontual | — | `routes/login.js` | `login/index.ejs` |
| Dashboard | `/dashboard` | Leitura | — | `routes/dashboard.js` | `dashboard/index.ejs` |
| Contas | `/contas` | CRUD real | **Sem criação** (contas nascem no cadastro do bigcrm-painel) | `routes/contas/listar.js` | `contas/listar.ejs` |
| Detalhe da conta | `/contas/:id` | CRUD real (edição) | **Rota própria**: formulário de plano e status na página | `routes/contas/detalhe.js` | `contas/detalhe.ejs` |
| Usuários | `/usuarios` | Leitura + ação pontual | **Modal** só de perfil e status (`PUT /usuarios/:id`); sem criar/excluir | `routes/usuarios/listar.js` | `usuarios/listar.ejs` |
| Clientes das contas | `/clientes` | Leitura | — | `routes/clientes/listar.js` | `clientes/listar.ejs` |
| Detalhe do cliente | `/clientes/:id` | Leitura | — | `routes/clientes/detalhe.js` | `clientes/detalhe.ejs` |
| Projetos | `/projetos` | Leitura | — | `routes/projetos/listar.js` | `projetos/listar.ejs` |
| Detalhe do projeto | `/projetos/:id` | Leitura | — | `routes/projetos/detalhe.js` | `projetos/detalhe.ejs` |
| Tarefas | `/tarefas` | Leitura | — | `routes/tarefas/listar.js` | `tarefas/listar.ejs` |
| Planos | `/planos` | CRUD real | **Modal** (`POST /planos`, `PUT /planos/:id`) | `routes/planos/listar.js` | `planos/listar.ejs` |
| Pagamentos | `/pagamentos` | Leitura | — | `routes/pagamentos/listar.js` | `pagamentos/listar.ejs` |
| Mensalidades (Vindi) | `/pagamentos/vindi` | Leitura | — | `routes/pagamentos/vindi.js` | `pagamentos/vindi.ejs` |
| Cobrança Vindi | `/vindi` | Ação pontual | Formulário na própria página (`PUT /vindi`, JSON) | `routes/vindi/config.js` | `vindi/config.ejs` |
| Websites | `/websites` | Leitura | — (o painel cria e edita) | `routes/websites/listar.js` | `websites/listar.ejs` |
| Detalhe do website | `/websites/:id` | Leitura | — Prévia do HTML de cada página em **modal** (`GET /websites/:id/paginas/:paginaId`, JSON) | `routes/websites/detalhe.js` | `websites/detalhe.ejs` |
| Notícias e blog | `/noticias` | Leitura | — (o painel cria e edita) | `routes/noticias/listar.js` | `noticias/listar.ejs` |
| Detalhe da notícia | `/noticias/:id` | Leitura | — | `routes/noticias/detalhe.js` | `noticias/detalhe.ejs` |
| Modelos de páginas | `/paginas-modelos` | CRUD real | **Modal** com abas Informações/HTML/Prévia + modal de confirmação de exclusão | `routes/paginas-modelos/listar.js` | `paginas-modelos/listar.ejs` |
| Administradores | `/administradores` | CRUD real | **Modal** (`POST`, `PUT /:id`) | `routes/administradores/listar.js` | `administradores/listar.ejs` |
| SAC — chamados | `/sac` | Leitura | — (o BackOffice não abre chamados) | `routes/sac/listar.js` | `sac/listar.ejs` |
| Detalhe do chamado | `/sac/:id` | Leitura + ações pontuais | Resposta e troca de situação **inline** via `fetch` | `routes/sac/detalhe.js` | `sac/detalhe.ejs` |
| Situações dos chamados | `/sac/situacoes` | CRUD real | **Modal** (`POST`, `PUT /:id`) + modal de confirmação de exclusão (`DELETE /:id`) | `routes/sac/situacoes.js` | `sac/situacoes.ejs` |
| Acessos | `/acessos` | Leitura | — | `routes/acessos/listar.js` | `acessos/listar.ejs` |
| Sessões ativas | `/sessoes` | Leitura + ação pontual | Encerrar sessão com modal de confirmação (`DELETE /sessoes/:ref`) | `routes/sessoes/listar.js` | `sessoes/listar.ejs` |

As decisões de rota × modal seguem o BackOffice antigo: lá, planos, administradores e modelos usavam `Dialog`, e conta e chamado eram páginas próprias. As telas de usuários, clientes, projetos, tarefas, situações, acessos e sessões foram criadas depois, para cobrir as 13 tabelas; websites e notícias/blog vieram em 2026-12-07: as de dados das contas são só consulta (o painel é o dono desses dados), com a exceção de perfil/status de usuário.

## Diagrama

```mermaid
flowchart TD
    Login["/login"] -->|credenciais válidas| Dash["/dashboard"]
    Dash --> Contas["/contas"]
    Dash -->|card Contas recentes| ContaDet["/contas/:id"]
    Dash -->|card Chamados abertos| SAC["/sac?situacao=0"]
    Contas -->|clique na linha| ContaDet
    ContaDet -->|POST salvar| ContaDet
    Planos["/planos"] -.->|modal| PlanoModal(("Novo/Editar plano"))
    Modelos["/paginas-modelos"] -.->|modal| ModeloModal(("Novo/Editar modelo"))
    Modelos -.->|modal| ModeloExc(("Confirmar exclusão"))
    Admins["/administradores"] -.->|modal| AdminModal(("Novo/Editar administrador"))
    Pag["/pagamentos"] -->|nome da conta| ContaDet
    SAC -->|clique na linha| SACDet["/sac/:id"]
    SACDet -->|nome da conta| ContaDet
    SACDet -.->|fetch| Resp(("Responder / mudar situação"))
    SitSAC["/sac/situacoes"] -.->|modal| SitModal(("Nova/Renomear/Excluir situação"))
    SitSAC -->|quantidade de chamados| SAC
    ContaDet -->|Gerenciar usuários| Usu["/usuarios?conta="]
    ContaDet -->|projeto| ProjDet["/projetos/:id"]
    ContaDet -->|cliente| CliDet["/clientes/:id"]
    Usu -.->|modal| UsuModal(("Perfil e status"))
    Cli["/clientes"] -->|clique na linha| CliDet
    CliDet -->|projeto| ProjDet
    Proj["/projetos"] -->|clique na linha| ProjDet
    ProjDet -->|Ver em Tarefas| Tar["/tarefas?projeto="]
    Tar -->|projeto| ProjDet
    Sites["/websites"] -->|clique na linha| SiteDet["/websites/:id"]
    Sites -->|posts| Not["/noticias?website="]
    SiteDet -.->|modal| SitePrev(("Prévia da página"))
    SiteDet -->|notícia| NotDet["/noticias/:id"]
    SiteDet -->|nome da conta| ContaDet
    Not -->|clique na linha| NotDet
    Not -->|website| SiteDet
    NotDet -->|website| SiteDet
    Acessos["/acessos"]
    Sess["/sessoes"] -.->|modal| SessModal(("Encerrar sessão"))
    Sair{{"Sair (POST /logout)"}} --> Login
```

Linhas tracejadas abrem um modal ou fazem uma chamada `fetch` sem sair da tela.

## Rotas

| Método | Rota | Resposta | Módulo | Acesso |
|---|---|---|---|---|
| GET | `/login` | página | login | público |
| POST | `/login` | redireciona para `/dashboard` ou volta à página com erro | login | público |
| POST | `/logout` | redireciona para `/login` | login | público |
| GET | `/` | redireciona para `/dashboard` | dashboard | admin |
| GET | `/dashboard` | página | dashboard | admin |
| GET | `/contas?q=&plano=&status=&pag=` | página | contas | admin |
| GET | `/contas/:id?salvo=1` | página | contas | admin |
| POST | `/contas/:id` | redireciona para `/contas/:id?salvo=1` ou volta à página com erro | contas | admin |
| GET | `/planos` | página | planos | admin |
| POST | `/planos` | JSON `{ plano }` | planos | admin |
| PUT | `/planos/:id` | JSON `{ plano }` | planos | admin |
| GET | `/pagamentos?q=&status=&pag=` | página | pagamentos | admin |
| GET | `/pagamentos/vindi?q=&status=&pag=` | página | pagamentos | admin |
| GET | `/vindi` | página | vindi | admin |
| PUT | `/vindi` | JSON `{ cfg }` (422 com `erros` por campo) | vindi | admin |
| POST | `/contas/:id/cobranca` | redireciona para `/contas/:id?salvo=1` ou volta à página com erro | contas | admin |
| GET | `/websites?q=&conta=&status=&pag=` | página | websites | admin |
| GET | `/websites/:id/paginas/:paginaId` | JSON `{ pagina }` (HTML para a prévia) | websites | admin |
| GET | `/websites/:id` | página | websites | admin |
| GET | `/noticias?q=&conta=&website=&canal=&pag=` | página | noticias | admin |
| GET | `/noticias/:id` | página | noticias | admin |
| GET | `/paginas-modelos` | página | paginas-modelos | admin |
| POST | `/paginas-modelos` | JSON `{ modelo }` | paginas-modelos | admin |
| PUT | `/paginas-modelos/:id` | JSON `{ modelo }` | paginas-modelos | admin |
| DELETE | `/paginas-modelos/:id` | JSON `{ ok }` | paginas-modelos | admin |
| GET | `/administradores` | página | administradores | admin |
| POST | `/administradores` | JSON `{ administrador }` | administradores | admin |
| PUT | `/administradores/:id` | JSON `{ administrador }` | administradores | admin |
| GET | `/sac?q=&situacao=&pag=` | página | sac | admin |
| POST | `/sac/:id/responder` | JSON `{ interacao }` | sac | admin |
| POST | `/sac/:id/situacao` | JSON `{ situacao }` | sac | admin |
| GET | `/sac/:id` | página | sac | admin |
| GET | `/sac/situacoes` | página | sac | admin |
| POST | `/sac/situacoes` | JSON `{ situacoes }` | sac | admin |
| PUT | `/sac/situacoes/:id` | JSON `{ situacoes }` | sac | admin |
| DELETE | `/sac/situacoes/:id` | JSON `{ situacoes }` | sac | admin |
| GET | `/usuarios?q=&conta=&perfil=&status=&pag=` | página | usuarios | admin |
| PUT | `/usuarios/:id` | JSON `{ usuario }` | usuarios | admin |
| GET | `/clientes?q=&conta=&status=&pag=` | página | clientes | admin |
| GET | `/clientes/:id` | página | clientes | admin |
| GET | `/projetos?q=&conta=&status=&pag=` | página | projetos | admin |
| GET | `/projetos/:id` | página | projetos | admin |
| GET | `/tarefas?q=&conta=&projeto=&situacao=&pag=` | página | tarefas | admin |
| GET | `/acessos?administrador=&de=&ate=&pag=` | página | acessos | admin |
| GET | `/sessoes` | página | sessoes | admin |
| DELETE | `/sessoes/:ref` | JSON `{ ok }` | sessoes | admin |

Rota protegida sem sessão: GET redireciona para `/login` e pedido JSON recebe `401 { erro }` (o `public/js/app.js` então leva para `/login`).

## Menu (sidebar)

Definido uma vez em `config/menu.js` (`GRUPOS`), usado pela sidebar, pelo caminho do topo e pelo rótulo acima do título na faixa hero (`grupoDe(slug)`). O item ativo é decidido por `paginaAtual === '<slug>'`, e o `<slug>` é o `pagina` passado no `res.render`.

| Grupo | Item | Slug | Rota |
|---|---|---|---|
| Visão geral | Dashboard | `dashboard` | `/dashboard` |
| Clientes Big CRM | Contas | `contas` | `/contas` |
| Clientes Big CRM | Usuários | `usuarios` | `/usuarios` |
| Clientes Big CRM | Clientes das contas | `clientes` | `/clientes` |
| Clientes Big CRM | Projetos | `projetos` | `/projetos` |
| Clientes Big CRM | Tarefas | `tarefas` | `/tarefas` |
| Financeiro | Planos | `planos` | `/planos` |
| Financeiro | Pagamentos | `pagamentos` | `/pagamentos` |
| Financeiro | Cobrança Vindi | `vindi` | `/vindi` |
| Conteúdo | Websites | `websites` | `/websites` |
| Conteúdo | Notícias e blog | `noticias` | `/noticias` |
| Conteúdo | Modelos de páginas | `paginas-modelos` | `/paginas-modelos` |
| Suporte | Chamados | `sac` | `/sac` |
| Suporte | Situações | `sac-situacoes` | `/sac/situacoes` |
| Administração | Administradores | `administradores` | `/administradores` |
| Administração | Acessos | `acessos` | `/acessos` |
| Administração | Sessões ativas | `sessoes` | `/sessoes` |

No pé da sidebar: avatar com iniciais, nome do administrador e botão Sair (`POST /logout`).

Topo (todas as telas logadas), como no bigcrm-painel: caminho "Grupo / Página", botão de tema claro/escuro (salvo no `localStorage`), avatar, nome e email do administrador, botão de sair. No celular, a sidebar abre como gaveta pelo botão de menu.

## Fluxos principais

**Mudar o plano de uma conta**
1. `/contas` → filtra ou busca → clica na linha.
2. `/contas/:id` → escolhe plano e status → "Salvar alterações".
3. `POST /contas/:id` → volta para `/contas/:id?salvo=1` com a mensagem de sucesso.

**Responder um chamado**
1. Dashboard (card "Chamados abertos") ou `/sac?situacao=0`.
2. Clica no chamado → `/sac/:id`.
3. Escreve e envia: a mensagem entra na conversa sem recarregar a página.
4. Opcional: muda a situação para "Em andamento" ou "Fechado". Com o chamado fechado, a caixa de resposta some.

**Criar um plano, administrador ou modelo**
1. Botão "Novo …" no topo da tela → abre o modal.
2. Salvar → `fetch` para o endpoint JSON. Com erro, a mensagem aparece abaixo do campo; com sucesso, o modal fecha, a lista atualiza e aparece um toast.

**Tirar o acesso de um usuário de uma conta**
1. `/contas/:id` → "Gerenciar usuários" (ou `/usuarios` e filtra pela conta).
2. Lápis na linha → status "Excluído" → Salvar. Se for o único gestor ativo, o modal pede para promover outro antes.

**Encerrar o login de um administrador**
1. `/sessoes` → "Encerrar" na sessão → confirmar. O navegador dele volta para o login no próximo clique.
2. Para impedir novo login, troque a senha em `/administradores`.
