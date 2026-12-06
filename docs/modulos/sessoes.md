# Módulo: Sessões ativas

## Objetivo
Ver quais logins do BackOffice estão abertos agora e **encerrar** a sessão de um navegador (por exemplo, um computador perdido ou um acesso suspeito). **Leitura com ação pontual**.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/sessoes/listar.js` | GET `/sessoes` e DELETE `/sessoes/:ref` (JSON) |
| `views/sessoes/listar.ejs` | Tabela e modal de confirmação; componente `sessoesTela()` |
| `routes/login.js` | Grava na sessão `ip`, `navegador` (user-agent, até 300 caracteres) e `inicio` |

## Telas / rotas
| Rota | Método | Descrição |
|---|---|---|
| `/sessoes` | GET | Sessões com `expires` no futuro e administrador logado |
| `/sessoes/:ref` | DELETE | Encerra a sessão → `{ ok }`. Não encontrada/expirada → `404`; a própria sessão → `409` |

## Funções

### `sessoesAtivas()`
- Lê `backoffice_sessoes` (`session_id`, `expires`, `data` JSON) e descarta as sem `admin`.
- Se a tabela ainda não existe (o store a cria na subida do app), devolve lista vazia.

### `refDe(sessionId)`
- Primeiros 24 caracteres do SHA-256 do id. **O `session_id` nunca vai para a página**: ele é a credencial do cookie, e mostrá-lo permitiria a um administrador assumir a sessão de outro. O DELETE recalcula o `ref` das sessões ativas para achar a certa.

### `resumirNavegador(ua)`
- Resumo legível do user-agent ("Chrome · Windows"); o texto completo aparece no `title`.

## Regras de negócio
- A sessão atual aparece marcada como "Você, agora" e não pode ser encerrada aqui (use Sair).
- Encerrar apaga a linha da sessão: o próximo pedido daquele navegador cai no login. Não impede um novo login; para isso, troque a senha em Administradores.
- Sessões criadas antes desta versão não têm IP, navegador e início (aparecem com "—").

## Tabelas utilizadas
`backoffice_sessoes` (lê e exclui; tabela própria do BackOffice).
