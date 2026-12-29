# CHG-0002 — AI Creative Studio

**Status:** Implementado em código; validação de build/browser pendente.  
**Branch alvo:** main  
**Objetivo:** substituir a experiência centrada em projetos e formulários por um estúdio cujo fluxo começa em uma URL e termina em entregáveis criativos gerados por IA.

## Escopo

- [x] Entrada única por URL e seleção de identidade, landing, mockups e PDF.
- [x] Skills internas e composição automática de instruções por entregável.
- [x] API LLM compatível com OpenAI Chat Completions, com provedor/modelo configuráveis.
- [x] HTML de landing page gerado pela LLM, sanitizado e pré-visualizado em iframe sandboxed.
- [x] Integração opcional de geração de imagens para mockups.
- [x] Prancha de identidade criada a partir da direção criativa retornada pela LLM.
- [x] PDF de apresentação via Playwright.
- [x] Biblioteca visual simplificada, independente de criações.
- [x] Histórico local e refinamento por instrução em linguagem natural.
- [x] Documentação de configuração e limitações.
- [ ] Executar typecheck/build/Playwright E2E com Node 24.
- [ ] Validar geração real com credenciais dos provedores configuradas e caso Locabens.

## Critério de aceite

Apenas URL + seleção de entregáveis deve acionar captura, contexto, direção criativa e produção sem formulário manual. Falhas de inspeção ou de geração visual devem ser explícitas. Os entregáveis devem compartilhar a mesma direção e permanecer exportáveis.


## Relação com CHG-0001 e estado do produto — 2026-12-28

CHG-0002 revisa o modelo de interação e o pipeline de produção descritos em CHG-0001:

- A unidade principal de interação passa a ser uma **criação**, iniciada por URL e entregáveis selecionados, em vez de exigir que o usuário entenda e gerencie um projeto/workspace completo.
- A LLM passa a compor perfil, oportunidade, direção visual e conteúdo dos entregáveis. Isso substitui a premissa anterior de renderização apenas determinística para essa experiência.
- A biblioteca de referências e a inspeção segura de sites podem continuar como subsistemas de suporte; não devem se transformar em etapas obrigatórias nem em uma estrutura que o usuário precise compreender para começar.
- A geração de imagem é uma integração separada e opcional, dependente de provedor configurado.

### Evidência de implementação versus capacidade operacional

O código em `app/api/generate/route.ts` contém uma chamada para um endpoint LLM compatível com `/chat/completions`. A rota exige `CREATIVE_ENGINE_LLM_MODEL` e exige chave de API, exceto para endpoint local compatível. Portanto, a presença da rota não prova que o ambiente em execução esteja configurado ou que a LLM esteja sendo chamada com sucesso.

A geração de mockups requer ainda configuração específica de provedor de imagens. Falhas devem ser apresentadas como falhas, não substituídas por placeholders.

### Feedback do responsável — 2026-12-28

O responsável informou que a experiência entregue ainda não corresponde ao resultado esperado: a interação ficou confusa em torno de projeto/biblioteca e o uso de LLM não está perceptível/funcional na experiência observada.

Consequência: o fluxo de CHG-0002 não deve ser declarado aceito apenas porque existe implementação de backend. UX, integração/configuração LLM e resultado gerado precisam ser reavaliados contra a intenção do produto. Nenhuma publicação ou aceite final está implícito neste registro.

### Precedência documental

Para o fluxo URL → criação → entregáveis, CHG-0002 e `docs/CREATIVE-STUDIO-2.md` prevalecem sobre a descrição de experiência/workspace de CHG-0001. Elementos reutilizáveis de CHG-0001 só permanecem ativos quando não contradizem esse fluxo e não aumentam a complexidade da experiência principal.
