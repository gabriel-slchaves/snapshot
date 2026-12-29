# Sistema de movimento

## Finalidades implementadas

| Movimento | Finalidade | Implementação |
|---|---|---|
| Entrada de página | Dar continuidade entre rotas e revelar a nova cena com leveza. | Opacity e deslocamento vertical curto em `PageTransition`. |
| Reveal em rolagem | Orientar o olhar para grupos que entram no viewport. | `Reveal`, uma única passagem, até 18 px, sem esconder o conteúdo em CSS. |
| Traço do fluxo de IA | Sugerir direção entre partes do sistema. | `stroke-dashoffset` lento no SVG da arquitetura; caminhos têm rótulos e não carregam informação exclusiva do movimento. |
| Menu mobile | Relacionar abertura/fechamento à altura do painel. | Opacity e height com easing dedicado; Escape fecha e devolve foco. |
| Nós e etapas | Confirmar a seleção e apresentar um novo contexto. | Mudança de border/cor/posição mínima e região `aria-live`. |
| FAQ | Tornar explícito o estado aberto ou fechado. | `<details>` nativo, marcador de adição/subtração e movimento de altura do conteúdo. |
| Simulação | Exibir feedback de início e conclusão. | Alteração do registro local, pequenos deslocamentos nos estados e informação textual. |

## Tokens

```css
--motion-fast: 140ms;
--motion-normal: 220ms;
--motion-emphasis: 420ms;
--motion-scene: 650ms;
--ease-out: cubic-bezier(.23, 1, .32, 1);
--ease-in-out: cubic-bezier(.77, 0, .175, 1);
--ease-drawer: cubic-bezier(.32, .72, 0, 1);
```

## Restrições

- Transform e opacity são usados para deslocamento e reveals. As transições de interface enumeram propriedades específicas, sem `transition: all`.
- Movimento da rota é breve e não bloqueia navegação. Sem overlay ou atraso artificial.
- Reveal é progressivo e utiliza once. Conteúdo não depende de loop nem permanece escondido depois da entrada.
- `useReducedMotion` neutraliza a maioria dos movimentos React; CSS encurta transitions e desliga animações quando a preferência está ativa.
- O traço animado do SVG é reduzido pelo media query. Nenhum conteúdo depende de hover.
- Não há scroll-jacking, parallax pesado, Three.js ou animação contínua do personagem.
