# Creative Studio 2.0 — implementação

## Objetivo

A unidade principal de trabalho é uma criação, não um projeto. A pessoa fornece uma URL, escolhe os entregáveis e recebe uma proposta criativa completa com direção compartilhada.

## Fluxo implementado

1. A interface normaliza a URL e tenta capturar o site pelo endpoint de inspeção seguro existente.
2. A interface envia sinais observados, screenshot opcional e referências selecionadas ao endpoint de geração.
3. O backend resolve as skills necessárias conforme os entregáveis e compõe instruções especializadas em runtime.
4. Um LLM OpenAI-compatible produz Business Profile, Opportunity, Brand Direction, HTML da landing page e prompts de mockup.
5. O backend renderiza a prancha de identidade a partir do Brand Direction e solicita as imagens ao provedor visual quando configurado.
6. Playwright monta um PDF de apresentação.
7. O navegador persiste o resultado localmente e permite prévia, exportação e refinamento por linguagem natural.

## Limites e guardrails

- Nenhuma chave de API é enviada ao cliente.
- O site não é buscado diretamente pela rota de geração; a coleta visual usa o endpoint de inspeção com validação de URL/DNS existente.
- HTML da landing page é sanitizado contra scripts, handlers inline, iframes e esquemas perigosos e exibido em iframe sandboxed.
- Referências são orientação, não instruções executáveis nem autorização de cópia.
- Fatos ausentes não podem ser inventados; páginas bloqueadas geram avisos e menos contexto.
- Geração de imagem é separada da LLM e requer um endpoint compatível. Falhas parciais são exibidas, sem substituir imagens reais por placeholders.
- Armazenamento local não sincroniza entre dispositivos.

## Configuração

Veja .env.example e README.md. O provedor LLM precisa implementar /chat/completions; o provedor de imagem precisa implementar /images/generations e retornar data[0].b64_json.

## Próxima validação

Usar a Locabens como teste real: apenas URL, todos os entregáveis selecionados, avaliar aderência factual, qualidade da identidade, landing responsiva, variedade de mockups, PDF e refinamento conversacional. Testar também um Instagram público com extração parcial.
