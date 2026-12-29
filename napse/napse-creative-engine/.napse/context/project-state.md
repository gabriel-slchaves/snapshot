# Estado do repositório — cache de implementação

**Snapshot verificado:** 2026-12-28  
**Repositório:** Napse-Digital/napse-creative-engine  
**Branch:** main  
**Commit-base observado:** bfff4fffab29f11bdb6d2a658d1025284620819f

## Propósito observado

Creative Studio para transformar uma URL pública e referências selecionadas em uma criação com identidade visual, landing page, mockups e/ou PDF. A experiência atual de código é URL-led; não deve exigir que o usuário compreenda um modelo completo de projetos/workspaces para iniciar uma criação.

## Implementação observada

- app/page.tsx apresenta views de Studio, Library e Creations, mantém a biblioteca de referências separada do histórico de criações e chama os endpoints de inspeção e geração.
- app/api/inspect/route.ts implementa inspeção de site com Playwright e validação de URL.
- app/api/generate/route.ts contém chamada real de código a um endpoint LLM compatível com /chat/completions. A rota exige CREATIVE_ENGINE_LLM_MODEL e exige API key, exceto quando usa endpoint local compatível.
- A geração de imagens é separada da LLM e exige CREATIVE_ENGINE_IMAGE_MODEL e endpoint compatível.
- .env.example deixa modelo e chaves sem valor. Portanto, o código contém a integração LLM, mas o repositório não prova que um ambiente de execução esteja configurado nem que uma chamada real tenha sido concluída.
- A inspeção pública está desabilitada por padrão no exemplo de ambiente (CREATIVE_ENGINE_ENABLE_SITE_INSPECTION=false).

## Divergências de produto/documentação

- CHG-0001 e a parte inicial de docs/architecture.md descrevem um workspace centrado em projetos, biblioteca de referências, canvas e produção determinística local sem geração paga.
- CHG-0002 e docs/CREATIVE-STUDIO-2.md revisam esse fluxo para uma criação iniciada por URL, com LLM e entregáveis orientados por uma direção compartilhada. CHG-0002 está agora em docs/engineering/changes/ e declara essa precedência para o fluxo principal.
- O responsável informou em 2026-12-28 que a experiência ainda parece confusa entre projeto/biblioteca, não é tão intuitiva quanto esperado e que a presença da LLM não está perceptível/funcional na experiência observada. Esse feedback reabre a aceitação de CHG-0002; não declarar UX nem integração LLM aceitas apenas pela existência dos endpoints.
- A biblioteca pode permanecer como capacidade auxiliar, mas sua exposição e complexidade na experiência principal precisam ser reavaliadas. Não converter esse registro em alteração de escopo sem decisão humana.

## Evidência de validação

- CI run 52322485203 no commit 758d780ce617da7854c9e3fd33ce962ef20d211a terminou em failure após a segunda tentativa. Os logs/steps não foram disponibilizados na inspeção; causa não classificada.
- Typecheck/build, E2E, configuração funcional de provedor, geração real, avaliação visual e aceitação do responsável não estão comprovados.
- Não declarar a primeira fatia ou o Creative Studio 2.0 validados.

## Autoridade e limites

- CHG-0001 e CHG-0002 são documentos bootstrap em docs/engineering/changes/, não registros executáveis do ALDC.
- A decomposição de execução histórica de CHG-0001 foi preservada em docs/engineering/records/CHG-0001-reference-library-execution-notes.md; .napse/tasks/ contém apenas README.md.
- Referências, URLs e materiais de clientes não são promovidos à biblioteca compartilhada sem revisão de origem/direitos.
- Nenhum asset de cliente, publicação externa ou ação em site é autorizado por este cache.
