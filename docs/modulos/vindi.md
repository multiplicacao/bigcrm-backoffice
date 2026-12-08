# Módulo: Cobrança Vindi

## Objetivo
Cadastrar as credenciais da Vindi (Vindi Pagamentos, ex-Yapay) e as regras de cobrança que o **bigcrm-painel** usa para cobrar as mensalidades em `/pagamento`. **Ação pontual**: uma tela com um formulário sobre uma linha única (`vindi_config`, `id = 1`). O mesmo token do BigDrop pode ser usado.

## Arquivos
| Arquivo | Responsabilidade |
|---|---|
| `routes/vindi/config.js` | GET `/vindi` e PUT `/vindi` |
| `views/vindi/config.ejs` | Formulário (Alpine `vindiTela`) e card do webhook |
| `config/criptoFinanceiro.js` | AES-256-GCM com `VINDI_SECRETS_KEY` (mesmo formato do painel) |
| `config/vindiTabelas.js` | Cria as tabelas Vindi na subida do app (idempotente) |
| `migrations/20261208_vindi.sql` | DDL das três tabelas (cópia da migration do painel) |

## Rotas
| Rota | Método | Descrição |
|---|---|---|
| `/vindi` | GET | Página com a configuração atual (tokens só mascarados) |
| `/vindi` | PUT | JSON `{ ambiente, dias_tolerancia, token_account?, reseller_token?, gerar_segredo? }` → `{ cfg }`; 422 `{ erro, erros }` |

## Funções

### `PUT /vindi`
- **Validação:** `ambiente` ∈ `sandbox`/`producao`; `dias_tolerancia` inteiro de 0 a 30; tokens com até 200 caracteres.
- **Tokens:** campo vazio **mantém** o valor gravado; preenchido substitui. São cifrados antes de ir ao banco e nunca voltam para a tela (só a versão mascarada: 1º caractere + 4 últimos).
- **Segredo do webhook:** `gerar_segredo` cria um novo (24 bytes aleatórios, hex, cifrado). Trocar o segredo muda a URL do webhook; avisos que a Vindi ainda mandar para a URL antiga são recusados, e a reconciliação horária do painel confirma esses pagamentos mesmo assim.
- **Sem `VINDI_SECRETS_KEY`:** recusa gravar (422) e a tela avisa.
- **Auditoria:** grava `atualizado_por` (e-mail do administrador) e `atualizado_em`.

### `carregar()`
- Devolve a config pronta para a tela: tokens mascarados (ou "(ilegível…)" se a chave mudou), se há segredo e a URL do webhook (`VINDI_WEBHOOK_URL` + `?s=<segredo>`) quando as duas coisas existem.

## Regras de negócio
- Quem cobra é o painel; o BackOffice só configura. O painel lê esta linha a cada cobrança.
- Tolerância (`dias_tolerancia`, padrão 2): vale para quem já é cliente e renova. Conta nova (`pendente`) não tem tolerância e precisa pagar para usar o sistema.
- O vencimento de cada conta é definido no detalhe da conta (`/contas/:id`, card "Cobrança (Vindi)").
- A mesma `VINDI_SECRETS_KEY` precisa estar no painel e no BackOffice; se uma delas mudar, os tokens têm de ser digitados de novo.

## Tabelas utilizadas
`vindi_config` (lê e grava). Ver também `vindi_assinaturas` e `vindi_cobrancas` em [banco-de-dados.md](../banco-de-dados.md).
