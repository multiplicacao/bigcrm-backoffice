# Documentação — bigcrm-backoffice

BackOffice do Big CRM: painel interno da equipe para administrar as **contas** (empresas clientes) e os dados delas (**usuários**, **clientes**, **projetos**, **tarefas**), **planos**, **pagamentos**, **websites** e **notícias/blog** das contas, **modelos de páginas**, o **SAC** (chamados e situações) e o próprio acesso (**administradores**, **acessos**, **sessões ativas**). Cobre as 28 tabelas (incluindo as 3 da cobrança Vindi) que o BackOffice usa, no mesmo visual do `bigcrm-painel`.

Substitui o BackOffice antigo feito no Lovable (`C:\Node\bigcrm-back`, rotas `/back/*`), com as mesmas telas, agora em Node.js + Express + EJS + Alpine.js e lendo o **mesmo banco MySQL do bigcrm-painel**.

> Regra do projeto: tudo que for criado, alterado ou removido no sistema é atualizado aqui na mesma tarefa (ver [CLAUDE.md](../CLAUDE.md)).

## Documentos

| Documento | Conteúdo |
|---|---|
| [arquitetura.md](arquitetura.md) | Tecnologias, pastas, fluxo de uma requisição, autenticação, deploy, variáveis de ambiente |
| [mapa-de-navegacao.md](mapa-de-navegacao.md) | Inventário de telas (classificação e rota × modal), rotas, menu e fluxos |
| [banco-de-dados.md](banco-de-dados.md) | Tabelas usadas, campos, relacionamentos e o que o BackOffice lê/grava |
| [banco-de-dados.html](banco-de-dados.html) | Versão visual: diagrama interativo de relacionamentos, fluxogramas dos dados e dicionário pesquisável (abrir no navegador a partir do repositório) |
| [design-system.md](design-system.md) | Tokens visuais, componentes e decisões de efeitos (toast, modal, vazio) |
| [modulos/](modulos/) | Um arquivo por módulo, com rotas, funções e regras |

## Módulos

| Módulo | Tipo | Arquivo |
|---|---|---|
| Login | Ação pontual | [modulos/login.md](modulos/login.md) |
| Dashboard | Leitura | [modulos/dashboard.md](modulos/dashboard.md) |
| Contas | CRUD real (sem criação), edição em rota própria; detalhe com dashboard da conta | [modulos/contas.md](modulos/contas.md) |
| Planos | CRUD real, criar/editar em modal | [modulos/planos.md](modulos/planos.md) |
| Pagamentos | Leitura (histórico antigo e mensalidades da Vindi) | [modulos/pagamentos.md](modulos/pagamentos.md) |
| Cobrança Vindi | Ação pontual (configuração) | [modulos/vindi.md](modulos/vindi.md) |
| Websites | Leitura (lista e detalhe, com prévia das páginas em modal) | [modulos/websites.md](modulos/websites.md) |
| Notícias e blog | Leitura (lista e detalhe) | [modulos/noticias.md](modulos/noticias.md) |
| Modelos de páginas | CRUD real, criar/editar/excluir em modal | [modulos/paginas-modelos.md](modulos/paginas-modelos.md) |
| Administradores | CRUD real, criar/editar em modal | [modulos/administradores.md](modulos/administradores.md) |
| Usuários | Leitura + ação pontual (perfil e status em modal) | [modulos/usuarios.md](modulos/usuarios.md) |
| Clientes das contas | Leitura (lista e detalhe) | [modulos/clientes.md](modulos/clientes.md) |
| Projetos | Leitura (lista e detalhe) | [modulos/projetos.md](modulos/projetos.md) |
| Tarefas | Leitura | [modulos/tarefas.md](modulos/tarefas.md) |
| SAC | Chamados: leitura + ações pontuais (responder, mudar situação). Situações: CRUD real em modal | [modulos/sac.md](modulos/sac.md) |
| Acessos | Leitura | [modulos/acessos.md](modulos/acessos.md) |
| Sessões ativas | Leitura + ação pontual (encerrar sessão) | [modulos/sessoes.md](modulos/sessoes.md) |

Para documentar um módulo novo, copie [modulos/_modelo.md](modulos/_modelo.md) e adicione uma linha acima.

## Rodando localmente

```bash
cp .env.example .env        # preencha DB_* e SESSION_SECRET
npm install
npm run build:css           # ou: npm run watch:css (em outro terminal)
npm run dev                 # node --watch app.js → http://localhost:3000
```

O primeiro acesso usa um administrador já existente na tabela `administradores`.

## Deploy

Easy Panel, a partir do [Dockerfile](../Dockerfile). Variáveis configuradas no próprio Easy Panel. A pasta `docs/` é versionada no git, mas fica **fora da imagem** (`.dockerignore`), então não vai para o servidor web.
