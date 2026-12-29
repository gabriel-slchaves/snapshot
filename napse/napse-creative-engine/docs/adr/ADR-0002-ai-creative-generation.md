# ADR-0002 — LLM e geração criativa por provedores configuráveis

**Status:** Aceita  
**Data:** 2026-12-28

## Contexto

O produto precisa receber uma URL e produzir propostas criativas de identidade visual, landing page, mockups e apresentações. Renderizadores determinísticos e briefings manuais não atendem à necessidade central.

## Decisão

1. O produto mantém um núcleo de geração no backend e usa endpoints compatíveis com OpenAI Chat Completions e Image Generations.
2. URL, sinais observados, screenshot e referências selecionadas alimentam um contexto comum.
3. Skills são capacidades internas versionadas e resolvidas automaticamente conforme os entregáveis selecionados.
4. A LLM produz perfil do negócio, oportunidade, direção visual, SVG de símbolo, HTML da landing e prompts de aplicações.
5. A prancha de identidade, a landing, os mockups e o PDF são produzidos a partir da mesma direção criativa.
6. O provedor LLM e o de imagens são configuráveis independentemente; serviços locais compatíveis são permitidos.
7. As chaves ficam exclusivamente no backend. Resultados e histórico persistem localmente no navegador.
8. O refinamento ocorre por instrução em linguagem natural e conserva o contexto anterior.

## Consequências

- Não há dependência estrutural de um único fornecedor.
- A qualidade final depende do modelo escolhido, dos dados acessíveis e do provedor de imagem.
- Mockups reais exigem um endpoint de geração visual; não serão substituídos silenciosamente por templates.
- O HTML gerado é sanitizado e exibido em iframe sandboxed.
- A captura e o PDF usam Playwright; o operador precisa instalar Chromium.
- A operação local é simples, mas sincronização multiusuário e armazenamento central não fazem parte deste recorte.
