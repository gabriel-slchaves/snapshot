# Relatório de QA da reconstrução

Data de implementação: 7 de dezembro de 2026  
Classificação de review: **ALIVE**

## Referência auditada

A captura original V5 em `review/captures/baseline-v5-1440.png` mostra uma homepage coerente em verde escuro, com lockup e personagem oficiais. A revisão aproveitou hierarquia, conteúdo e ativos. As rotas internas e a resposta dos diagramas foram adicionadas para dar mais contexto sem sugerir um produto genérico ou integração real.

## Cobertura planejada pelo runner

`tools/qa-browser.mjs` registra as sete rotas em cinco viewports (1440 × 900, 1280 × 800, 768 × 1024, 390 × 844 e 360 × 800). Nas rotas principal e internas captura primeiro viewport e página completa em 1440 × 900 e 390 × 844. Também exercita refresh, navegação mobile, FAQ, camadas da arquitetura, timeline, simulação e preferência reduced motion.

## Resultados

## Resultado final

- Build de produção concluído; TypeScript, ESLint e os 59 checks do validador passaram.
- Playwright no Chrome verificou 35 combinações de rota e viewport (sete rotas por cinco tamanhos), refresh direto, imagens, links nomeados, overflow e erros do navegador.
- Sete verificações de interação passaram: navegação mobile e Escape, FAQ por teclado, diagrama e timeline por teclado, simulação local, reduced motion e CTA de WhatsApp visível no primeiro viewport de contato.
- Foram capturados 28 screenshots de viewport e página completa e seis telas de estado interativo, além da referência anterior V5.
- Nenhum erro de console, request local com falha, imagem quebrada ou overflow horizontal foi encontrado.
- O repositório não tinha uma suíte de testes unitários separada. O QA funcional foi executado no navegador.

A inspeção independente das páginas completas, primeiros viewports, composições mobile e estados interativos aprovou o resultado como `ALIVE`: identidade reconhecível, hero proprietário, ritmo editorial e diagramas alinhados ao conteúdo. As imagens ficam em `review/captures/`; resultados estruturados em `review/browser-qa-results.json`.

## Pontos de publicação

- A meta `noindex,nofollow` continua presente enquanto esta versão está em revisão.
- `robots.txt` foi copiado sem alteração para `public/robots.txt`.
- O CTA continua apontando para `https://wa.me/5518991657817`; validar o destino antes da publicação.
- A imagem OG não recebe URL absoluta enquanto domínio oficial não estiver confirmado.
- Nenhum commit, push ou deploy foi feito nesta execução.
