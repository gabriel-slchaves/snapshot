# Shell autenticado

Este documento registra o contrato visual compartilhado pelas telas autenticadas do MedCortex. A implementação canônica fica em `AppContainer` e nos tokens `--cc-*` de `index.css`.

## Container e espaçamento

- `AppContainer` é o elemento de conteúdo de primeiro nível das páginas autenticadas.
- A largura padrão é limitada a `80rem`; as variantes `narrow` e `wide` usam `64rem` e `96rem`.
- O recuo lateral é fluido entre `1rem` e `3rem`, sem breakpoint abrupto.
- O espaçamento vertical é fluido entre `1.75rem` e `3rem`; fluxos especiais podem usar `compact` ou `none`.
- Filhos diretos podem encolher (`min-width: 0`) para evitar que grids, tabelas ou textos ampliem o viewport.

## Tipografia

Os tokens de tipo são:

- `--cc-type-caption`: metadados e rótulos auxiliares;
- `--cc-type-body-sm`: texto secundário;
- `--cc-type-body`: corpo padrão;
- `--cc-type-section`: títulos de seção fluidos;
- `--cc-type-page`: título principal fluido.

As classes `cc-page-title`, `cc-section-title`, `cc-body-text` e `cc-caption` aplicam esses tokens e respeitam as cores do tema ativo.

## Estados de interação

- Botões primário e outline têm altura mínima de `44px`, estados de hover, pressionado, foco visível e desabilitado.
- Cards estáticos não se movem no hover.
- Um card acionável deve usar semântica interativa apropriada e `data-interactive="true"`; assim recebe hover, pressionado e foco visível.
- `prefers-reduced-motion: reduce` remove transições e deslocamentos decorativos.
- `aria-disabled="true"` deve ser acompanhado pelo bloqueio real da ação e remoção da ordem de tabulação quando o elemento não for um `button`.

## Critérios responsivos

- O shell deve permanecer utilizável a partir de `320px` CSS sem sobreposição ou rolagem horizontal causada pelo container.
- A largura do conteúdo nunca depende de um valor fixo da navegação lateral.
- Grids devem reduzir colunas antes de comprimir controles ou textos abaixo da largura utilizável.
- A ordem visual deve preservar a ordem do DOM em todos os breakpoints.
- Zoom de navegador a `200%` deve manter ações essenciais alcançáveis e foco visível.

## Navegação

- Em desktop, a sidebar alterna entre `20rem` e `6rem`; a preferência fica somente no navegador em `medcortex:sidebar-collapsed`.
- Quando recolhida, os rótulos continuam disponíveis como nomes acessíveis e tooltips nativos.
- Abaixo do breakpoint `lg`, um cabeçalho fixo expõe a marca e abre um drawer modal com foco contido, fechamento por `Escape`, botão explícito e retorno de foco.
- A seleção de uma rota fecha o drawer móvel.
- O deslocamento do conteúdo acompanha a largura da sidebar sem sobreposição e desativa a transição quando o sistema solicita movimento reduzido.
