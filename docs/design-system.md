# Design system

Fonte única de verdade visual. Toda tela usa estes tokens via classes Tailwind; **nenhuma view cria cor, raio, sombra ou fonte nova** nem usa hex solto.

Identidade: **o mesmo visual do bigcrm-painel** (redesign 2026-10: navy `#0F2A47`, teal `#0E7C86`, mint `#5EEAD4`, fonte Plus Jakarta Sans), com a mesma casca: sidebar navy com brilho, topo translúcido com o caminho da página, faixa hero navy no topo de cada página e o mesmo login. Diferença: o BackOffice não tem cor por conta, então onde o painel usa `--tema_cor_principal_1` aqui é `hsl(var(--primary))`, e onde usa `--tema_cor_claro` aqui é `hsl(var(--mint))`.

## Onde ficam os valores

| Arquivo | O que contém |
|---|---|
| `public/css/tokens.css` | Variáveis `--x` (HSL sem `hsl()`) do tema claro (`:root`) e escuro (`.dark`), mais o raio e as sombras |
| `tailwind.config.js` | `extend.colors` apontando para `hsl(var(--x))`, além de fontFamily, borderRadius, boxShadow e container |
| `src/input.css` | `@tailwind` e as classes de componente (`.btn`, `.input`, `.card`, `.badge`, `.tabela`, `.modal-*`) |
| `public/css/style.css` | **Gerado** pelo build. Não editar |

## Cores (tokens)

| Token | Uso | Claro | Escuro |
|---|---|---|---|
| `background` / `foreground` | fundo e texto da página | `216 26% 96%` / `215 19% 13%` | `211 67% 8%` / `210 40% 92%` |
| `card` | cartões, modais, topo | `0 0% 100%` | `211 60% 13%` |
| `primary` | ações principais, item ativo do menu | `185 81% 29%` (teal) | `185 70% 40%` |
| `accent` | avatar, ícones de destaque | `185 50% 94%` | `185 50% 18%` |
| `muted` | hover, fundos neutros, texto secundário | `220 23% 96%` / `214 11% 40%` | `212 59% 16%` / `212 20% 64%` |
| `destructive` | excluir, erro | `0 72% 51%` | `0 72% 56%` |
| `success` | ativo, pago, fechado | `160 84% 30%` | `160 70% 42%` |
| `warning` | pendente, aberto | `38 92% 42%` | `38 92% 55%` |
| `info` | em andamento | `217 91% 52%` | `217 91% 64%` |
| `border` / `input` / `ring` | bordas, campos, foco | `218 17% 91%` / `218 17% 88%` / teal | `212 50% 21%` / `212 50% 24%` / teal |
| `navy`, `navy-deep` | fundo do login, overlay dos modais | `211 65% 17%` / `211 58% 13%` | — |
| `mint` | destaques sobre o navy: item ativo do menu (ícone e barra de luz), rótulo do grupo na faixa hero, avatar, login | `170 77% 64%` | — |
| `sidebar-*` | sidebar navy fixa (`background`, `foreground`, `muted`, `accent`, `border`) | | |

Os status usam sempre `success` / `warning` / `info` / `destructive` (o BackOffice antigo usava `yellow-500`, `blue-500` e similares soltos).

## Tipografia, raio, sombra, layout

- **Fonte:** `font-sans` = Plus Jakarta Sans (Google Fonts, pesos 400/500/600/700). `font-mono` para HTML e chaves.
- **Raio:** `--radius: 0.625rem` → `rounded-lg` = 10px, `rounded-md` = 8px, `rounded-sm` = 6px.
- **Sombras:** `shadow-card` (cartões), `shadow-modal` (modais e toasts), `shadow-hero` (faixa hero, `--shadow-hero`) e `shadow-glow` (botão principal do login, `--shadow-glow`).
- **Container:** centralizado, `padding: 2rem`, máximo de `1400px` em `2xl`. Breakpoints padrão do Tailwind (`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1400).
- **Layout:** sidebar navy de `252px`, fixa (`sticky`) a partir de `md`; no celular vira gaveta. Conteúdo em `<main>` com `p-4 md:p-6 lg:p-8`. Topo `h-16` translúcido (`bg-card/85 backdrop-blur-xl`).
- **Títulos:** página na faixa hero (`text-[26px] md:text-[30px] font-bold`, grupo acima em `text-[11px]` uppercase mint), cartão `.card-title` (`text-base font-semibold`), modal `text-lg font-semibold`.

## Componentes (em `src/input.css`)

Estados `hover`, `focus-visible`, `active` e `disabled` definidos **uma vez** na classe.

| Classe | Variações |
|---|---|
| `.btn` | `.btn-primary`, `.btn-outline`, `.btn-ghost`, `.btn-destructive`, tamanhos `.btn-sm`, `.btn-icon` |
| `.input` | também em `select` e `textarea`; `.input-erro` para campo inválido; `.label`, `.campo-erro` |
| `.card` | `.card-header`, `.card-title`, `.card-body` |
| `.badge` | `.badge-success`, `.badge-warning`, `.badge-info`, `.badge-danger`, `.badge-muted` |
| `.tabela` | cabeçalho e linhas padronizados; `.linha-link` para linha clicável |
| `.modal-overlay` / `.modal-painel` | `.modal-cabecalho`, `.modal-corpo`, `.modal-rodape` (largura padrão `max-w-lg`; o modal de modelos usa `max-w-4xl`; confirmações e modais de um campo usam `max-w-md`) |
| `.btn-topo` | botões quadrados de 36px (raio 10px) do topo, como no painel |
| `.nav-item` | itens da sidebar: `.nav-item-on` (gradiente mint) + `.nav-ativo` (barra de luz) ou `.nav-item-off`; `.nav-grupo` para o título do grupo |
| `.avatar` | círculo com iniciais, gradiente `primary → mint`, texto navy |
| `.btn-brilho` | brilho que atravessa o botão no hover (botão principal do login e "Nova …" na faixa hero) |
| `.page-hero` | faixa navy do `page-header.ejs`, com `.page-hero-dots` (grade de pontos) e `.page-hero-aurora` (mancha de luz). Dentro dela `.btn-outline`, `.btn-ghost` e `.input` viram "vidro" |

Partials visuais compartilhados: `icone.ejs` (ícones do Lucide inline), `estado-vazio.ejs`, `paginacao.ejs`, `page-header.ejs`.

## Decisões de efeitos

| Efeito | Decisão | Implementação |
|---|---|---|
| Abrir/fechar modal | **Alpine `x-transition`** | overlay `x-transition.opacity`; painel com `ease-out duration-200` de `opacity-0 scale-95` → `opacity-100 scale-100` e `ease-in duration-150` na saída. Mesmos valores em todos os modais |
| Toast | **Alpine `x-transition`** + store global | `Alpine.store('toast').ok()/erro()` (`public/js/app.js`), renderizado no `footer.ejs`; some em 3,5s |
| Gaveta do menu (celular) | CSS `transition-transform` + Alpine (estado) | `translate-x` na sidebar e overlay com `x-transition.opacity` |
| Estado vazio | **Estático**, sem animação | partial `estado-vazio.ejs` |
| Skeleton | **Não usado** (páginas renderizadas no servidor). Se precisar, `animate-pulse` nativo do Tailwind | — |
| Hover/foco | CSS puro (`transition-colors`) | nas classes de componente |
| Faixa hero | Keyframe `hero-deriva` (20s) na aurora, só `transform` | `src/input.css`, igual ao painel |
| Barras de rolagem | CSS (`::-webkit-scrollbar` e `scrollbar-color`) na cor primária; fina e clara na sidebar | `src/input.css` |
| Login | Keyframes próprios da tela (entrada escalonada, Ken Burns, auroras, borda viva, tremida do erro) + canvas `public/js/fluxo-leads.js` | `<style>` em `views/login/index.ejs` |

Sem `tailwindcss-animate`. Os únicos keyframes são os de decoração copiados do painel (faixa hero e login), e todos param com `prefers-reduced-motion`.

## Tema claro/escuro

Classe `dark` no `<html>`, alternada pelo botão do topo e salva no `localStorage` (`bo-tema`). Um script no `<head>` aplica o tema antes da pintura, para a tela não piscar.
