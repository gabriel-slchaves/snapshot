# Napse Digital Design Playbook

Versão 1.0 · 7 de dezembro de 2026

Este playbook transforma o contexto e os ativos da Napse em critérios de direção de arte e engenharia de interface. As referências externas orientam o método; a identidade da Napse, o conteúdo institucional e os ativos com procedência documentada continuam sendo a fonte visual primária.

## Princípios de composição

- Planejar cada página como uma sequência de cenas e cada seção pelo seu papel na narrativa.
- Fazer uma pergunta visual por composição: o que deve chamar atenção, onde a leitura começa e como a próxima seção se conecta.
- Preferir colunas editoriais, listas, linhas, timelines, diagramas e áreas negativas a uma coleção de cartões.
- Reservar momentos visuais fortes para conteúdo que os justifique. A homepage pode ser cinematográfica; a arquitetura pede um diagrama; o método pede progressão.
- Alternar superfícies profundas e claras quando isso ajudar a leitura e o ritmo. Evitar faixas decorativas sem função.
- Manter uma composição própria por página dentro de um sistema comum de tipografia, cor, movimento e navegação.

## Identidade e conteúdo

- Usar os tokens oficiais listados em `src/styles/tokens.css`. Não criar uma paleta alternativa.
- Manrope é a família de títulos, Inter é a família de leitura e UI, DM Mono fica para índices e metadados técnicos.
- Preservar o lockup e os demais arquivos de marca originais. Não desenhar o logotipo por CSS ou alterar suas proporções.
- Preservar sentido, escopo comercial e linguagem institucional. Não inventar casos, clientes, certificações, números, garantias ou integrações ativas.
- Descrever Napse como engenharia de software, IA, automação e integração para necessidades de operação empresarial.
- Identificar toda simulação e diagrama conceitual de forma visível.

## Uso de fotografia e ativos

- Preferir os ativos entregues e seus derivados de procedência conhecida. A imagem do personagem integra a cena do hero, sem ser isolada em um cartão genérico.
- Usar iluminação esmeralda com parcimônia, sombras profundas e contraste suficiente para leitura.
- Não atribuir às imagens de referência a condição de ativo da marca.
- Para novas fotografias, verificar licenças, origem, resolução, crop e desempenho antes de incorporar ao build.
- Registrar novos ativos em `assets/asset-manifest.json` ou no documento de procedência aplicável antes da publicação.

## Critérios anti-template

- Não repetir a mesma grade de quatro cartões por toda a página.
- Não adicionar gradientes, brilhos, blur ou glass por hábito. Cada efeito precisa explicar um foco, uma camada ou um estado.
- Não tratar complexidade como sofisticação. Uma linha precisa ou uma decisão tipográfica pode resolver melhor que uma cena animada.
- Revisar quantas vezes a mesma composição foi usada e variar o ritmo sem perder coerência.
- Justificar decisões pelo posicionamento, pelo conteúdo, pelo público e pela função da seção.

## Componentes e padrões aprovados

- Header sticky discreto, logotipo oficial, rota atual visível e menu mobile acessível.
- `PageHero` como moldura editorial de páginas internas; o corpo de cada página deve manter composição específica.
- `ArchitectureDiagram` para camadas conceituais selecionáveis, com explicação textual equivalente.
- `MethodTimeline` para etapas que progridem e revelam informação contextual.
- `<details>` para perguntas que permanecem legíveis e operáveis com teclado.
- `ContactLink` centraliza o destino de WhatsApp já utilizado pela versão anterior.
- Links e botões devem informar sua ação por texto, foco visível e estados de hover/active.

## Movimento

- Começar pela finalidade: feedback, transição de estado, continuidade, explicação ou orientação.
- Usar entrada curta de conteúdo, progressão de etapas e traços de SVG quando ajudam a compreender o sistema.
- Manter conteúdo visível se a animação não iniciar. Respeitar `prefers-reduced-motion` em JavaScript e CSS.
- Usar transform e opacity para movimento de interface. Não animar blocos grandes de blur ou layout repetidamente.
- Nunca prender o scroll, atrasar a navegação por espetáculo ou manter movimento contínuo sem propósito.
- Ver [MOTION-SYSTEM.md](./MOTION-SYSTEM.md) para tokens e estados implementados.

## Acessibilidade, responsividade e performance

- Usar títulos em sequência, landmarks, labels, alt text, controles nativos e foco visível.
- Tornar a navegação utilizável por teclado; fechar o menu com Escape e devolver o foco ao controle que o abriu.
- Testar 1440 × 900, 1280 × 800, 768 × 1024, 390 × 844 e 360 × 800.
- Criar um arranjo mobile intencional onde diagrama, hero ou navegação pedirem outra organização.
- Dimensionar imagens, indicar largura e altura, carregar prioritariamente o hero e deixar os demais recursos sob demanda quando aplicável.
- Evitar dependências e estados de animação que aumentem custo sem melhorar compreensão.

## Crítica visual e aprovação

1. Auditar a versão existente e preservar o que funciona.
2. Explorar pelo menos três direções antes de escolher uma.
3. Consolidar tokens, conteúdo, componentes e decisões antes de escalar a implementação.
4. Renderizar todas as páginas nos tamanhos definidos e inspecionar capturas de viewport e página completa.
5. Corrigir primeiro hierarquia, contraste, composição, overflow e navegação; depois refinar microdetalhes.
6. Classificar o resultado como `ALIVE`, `TEMPLATED` ou `FLAT`.

`ALIVE` significa que a composição tem presença, varia de acordo com o conteúdo, mantém uma identidade reconhecível e continua clara em todos os tamanhos. Só esse estado aprova a revisão visual. Um build sem erros é o mínimo técnico, não uma evidência de qualidade visual.

## Procedimento de QA

- `npm run build`, `npm run typecheck`, `npm run lint` e `npm run validate`.
- `npm run preview -- --host 127.0.0.1 --port 4174` seguido de `npm run qa:browser`.
- Conferir as sete rotas, refresh direto, estados interativos, reduced motion, imagens e ausência de erros e overflow.
- Registrar os resultados e limitações em [QA-REPORT.md](./QA-REPORT.md). Não publicar nem remover `noindex,nofollow` enquanto o site estiver em revisão.

## Referências metodológicas

- [Taste Skill](https://github.com/Leonxlnx/taste-skill): composição, direção, diversidade e inspeção em navegador.
- [Design Skill Lab](https://github.com/caocong1/design-skill-lab): explorar direções, comparar alternativas e iterar com evidência visual.
- [Frontend Craft](https://github.com/nattergabriel/frontend-craft): auditar antes de compor e fundamentar escolhas contra padrões automáticos.
- [Impeccable](https://github.com/pbakaus/impeccable): crítica visual, hierarquia, acessibilidade, responsividade e acabamento.
- [Emil Design Engineering](https://github.com/emilkowalski/skills): movimento com função e atenção a desempenho e reduced motion.
- [Vercel Web Interface Guidelines](https://vercel.com/design/guidelines): semântica, navegação, responsividade e interação.
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): apoio para padrões sem substituir a identidade fornecida.
- [Design Review](https://github.com/davidgarciagordo/design-review): inspeção do produto renderizado e gate ALIVE.
