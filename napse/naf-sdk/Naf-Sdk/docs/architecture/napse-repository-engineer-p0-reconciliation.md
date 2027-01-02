# P0 — Reconciliação arquitetural do napse.repository-engineer

**Status:** análise documental concluída; prova executável de compatibilidade pendente.  
**Agente:** `napse.repository-engineer`  
**Repositório:** Snapshot / NAF SDK  
**Base inspecionada:** `main` (estado remoto consultado durante P0).

## 1. Resultado executivo

A arquitetura atual já define três responsabilidades que o plano do piloto precisa respeitar:

1. **NAF Runtime / LangGraph:** execução de grafos, estado de execução, checkpoints, interrupções e retomada.
2. **Napse Core:** contratos operacionais de missão, task, gates, políticas, coordenação e continuidade; é a camada de Harness/NOF do framework.
3. **Chavess:** engine/control plane upstream do Harness, encapsulado por adapter de propriedade do `napse-core`; seus nomes e contratos não devem vazar para o NAF.

**Decisão recomendada para o piloto:** manter LangGraph como runtime e Napse Core como autoridade de coordenação/governança. Não adotar Deep Agents como segundo harness padrão neste momento. Fazer uma prova técnica isolada apenas se surgir uma lacuna concreta que Chavess + Napse Core + LangGraph não cubram. Deep Agents permanece alternativa avaliável, não dependência aprovada.

Isso não rejeita Deep Agents por capacidade. A documentação atual o descreve como harness construído sobre LangGraph, com filesystem virtual, gestão de contexto, subagentes e human-in-the-loop. Justamente por já haver um upstream de harness definido para o Napse Core, adotá-lo sem delimitar responsabilidades criaria sobreposição.

## 2. Evidências encontradas no repositório

### 2.1 Fontes canônicas e decisões

- `README.md` aponta `docs/prompts/NAF_SDK_MASTER_PROMPT.md` como prompt canônico e lista Notion/Linear como fontes superiores.
- `.napse/config.yaml` declara `engine_upstream: chavess`, `integration_mode: embedded_adapter` e `adapter_owner: napse-core`.
- `packages/napse-core/README.md` confirma que Chavess fornece a engine/control plane upstream do Harness; o adapter ainda precisa ser materializado em NAPSE-30.
- `docs/adr/ADR-0006-langgraph-coding-agent.md` está **accepted**: define o Napse Core Coordinator sobre LangGraph Python, em `packages/core/src/naf_sdk/runtime/coding_agent`, com wrapper em `apps/worker`. A mesma ADR registra Deep Agents como alternativa **adiada** porque o MVP exigia controle explícito de nós/estado.
- `docs/adr/ADR-0008-agent-ownership-and-nomenclature.md` define NAF Kernel, NAF Runtime e Napse Core Coordinator, além de ownership entre Codex e Claude.
- `packages/core/pyproject.toml` depende de LangGraph e LangChain Core; não declara Deep Agents.
- `packages/napse-core/pyproject.toml` depende de `naf-sdk`; não declara Chavess como dependência Python no estado consultado.
- `packages/napse-core/src/napse_core/roles.py` já define Planner, Generator, Evaluator e Fixer, com restrições de escrita e aprovação.
- `packages/core/src/naf_sdk/runtime/graph.py` contém apenas um grafo Echo mínimo; `runtime/patterns.py` contém seis builders determinísticos.
- `packages/core/src/naf_sdk/coding_agent/routing.py` contém classificação de escopo e roteamento Codex/Claude.
- `packages/napse-core/README.md` descreve o Harness como esqueleto e a implementação como pendente da F2.

### 2.2 Correção de referências do plano inicial

Os arquivos `0003-fonte-canonica-naf-sdk-inventory-agent.md` e `0004-catalogo-unico-de-agentes.md` não foram encontrados no diretório canônico `napse/naf-sdk/Naf-Sdk/.napse/decisions/` consultado. O diretório contém apenas decisões 0001 e 0002. Não usar aquelas referências como decisões vigentes sem localizar sua fonte real.

A decisão vigente encontrada para o coding agent é ADR-0006, e ela adia Deep Agents. Isso precisa ser reconciliado formalmente com a direção posterior discutida para a Napse antes de qualquer alteração de dependências.

## 3. Separação proposta de responsabilidades

| Componente | Autoridade proposta | Não deve assumir |
|---|---|---|
| NAF Runtime (LangGraph) | Execução do grafo, transições, estado por execução, interrupções e retomada | Política de negócio, autorização de ferramentas ou fonte canônica da missão |
| Napse Core | Missão, task, papéis, políticas, gates, aprovações, handoff, auditoria e adapter upstream | Implementar um segundo runtime de grafo |
| Chavess | Operações especializadas de engenharia por adapter Napse | Identidade/lifecycle geral de agentes NAF ou contratos públicos Napse |
| Deep Agents | Opcional; somente se uma lacuna demonstrada justificar o harness adicional | Ser adotado como autoridade concorrente do Napse Core ou duplicar Chavess |
| Agente `napse.repository-engineer` | Identidade e contrato mission-facing para engenharia de repositórios | Tornar-se um segundo Napse Core Coordinator sem decisão explícita |

## 4. Identidade e localização

Há uma distinção necessária:

- **Napse Core Coordinator** é o coordenador build-time já definido pela ADR-0006, com responsabilidades de coordenação e roteamento Codex/Claude.
- **`napse.repository-engineer`** deve ser a identidade do agente que recebe uma missão de engenharia de repositório e a executa sob as políticas do Napse Core.

Recomendação: não criar um segundo coordenador. Registrar `napse.repository-engineer` como agente de execução/engenharia, consumindo os contratos e gates do Napse Core. O grafo e o wrapper devem reutilizar a estrutura de runtime já reservada pela ADR-0006, se a inspeção do código confirmar que ela ainda é apenas scaffold. Manifesto e evals devem seguir o padrão NAF já declarado em `.napse/config.yaml`; a localização física definitiva deve ser alinhada à descoberta de agentes e ao catálogo central, cuja decisão referenciada no plano não foi localizada nesta árvore.

## 5. Persistência: autoridade por tipo de dado

Não escolher entre “checkpointer LangGraph” e “armazenamento NAF” como se fossem alternativas mutuamente exclusivas.

| Tipo de estado | Autoridade recomendada | Papel |
|---|---|---|
| Estado de execução do grafo, interrupção e retomada | LangGraph checkpointer | Estado técnico por thread/run |
| Missão, task, aprovação, eventos, resultados de gates e artefatos | PostgreSQL / NAF operacional | Estado durável de domínio e auditoria |
| Preferências e conhecimento reutilizável entre missões | NAF Memory / stores conforme políticas | Memória de longo prazo, com escopo |
| Continuidade portátil do repositório | `.napse/` | Cache/checkpoint operacional derivado; nunca fonte primária |

LangGraph documenta checkpointers como persistência de estado por thread e Stores como persistência de dados definidos pela aplicação entre threads. A arquitetura do NAF já designa PostgreSQL como source of truth relacional e Redis como estado/cache de curto prazo. Assim, o checkpointer não deve substituir o modelo operacional de missão, nem o PostgreSQL precisa armazenar cópias redundantes de cada snapshot interno do grafo.

## 6. Deep Agents: prova técnica mínima, caso autorizada

A documentação oficial descreve Deep Agents como harness sobre LangGraph, não como runtime alternativo. Inclui filesystem virtual com backends configuráveis, tools, contexto/skills, subagentes e interrupções human-in-the-loop. Há também riscos de integração que exigem teste:

- A superfície padrão inclui ferramentas de escrita/edição e, conforme o backend, execução de shell e exclusão.
- Regras de permissões do filesystem não se aplicam automaticamente ao backend sandbox que oferece execução arbitrária; a fronteira precisa ser aplicada no backend/policy layer.
- Subagentes são capacidades do harness e devem permanecer desabilitados no piloto inicial, que exclui swarm/delegação autônoma.
- O harness aceita tools/MCP e checkpointer customizável, então integração técnica com LangGraph parece plausível documentalmente; isso não prova compatibilidade com contratos NAF, adapter Chavess ou modelo de aprovação Napse.

Se houver autorização para a prova, comparar:
1. LangGraph + Napse Core + Chavess adapter (baseline).
2. A mesma composição com Deep Agents apenas como camada de harness, sem duplicar runtime, sem subagentes e com ferramentas destrutivas removidas/interruptidas.

Critérios: identidade NAF preservada; mesmo contrato de missão; autorização Napse aplicada fora do modelo; escrita bloqueada antes de aprovação; execução confinada; checkpoint/restart; nenhum segundo registro de missão ou fonte de verdade; evals e evidências reproduzíveis.

## 7. Decisões P0 propostas

| ID | Proposta | Estado |
|---|---|---|
| P0-1 | LangGraph permanece o único runtime de grafo do piloto | Alinhado à ADR-0006 |
| P0-2 | Napse Core é autoridade de missão, políticas, gates, aprovação e handoff | Alinhado ao master prompt/config |
| P0-3 | Chavess continua upstream de engenharia atrás do adapter Napse Core | Alinhado à config e README |
| P0-4 | Deep Agents não entra como dependência até demonstrar lacuna/ganho | Requer reconciliar formalmente ADR-0006 com direção posterior |
| P0-5 | Checkpointer guarda estado técnico da execução; PostgreSQL guarda estado operacional da missão | Proposta consistente com arquitetura |
| P0-6 | `napse.repository-engineer` é executor mission-facing, não um segundo Coordinator | Requer registrar em ADR/manifesto |
| P0-7 | Sem swarm/subagentes no primeiro piloto | Alinhado ao escopo aprovado |

## 8. Bloqueios para avançar à implementação

1. Localizar ou substituir as decisões 0003/0004 citadas no plano, que não apareceram no diretório canônico.
2. Ler as decisões vivas no Notion e comentários/estado das issues Linear citadas pelo master prompt; essas fontes superiores não foram consultadas nesta análise.
3. Resolver formalmente a relação entre ADR-0006 (Deep Agents adiado) e a direção posterior.
4. Inspecionar NAPSE-30 e o adapter Chavess para descobrir o contrato real, estado de implementação, isolamento e limites.
5. Definir onde o manifesto de `napse.repository-engineer` vive e como o registry o descobre.
6. Executar prova de compatibilidade em ambiente descartável; a análise documental não é uma prova executável.

**Conclusão:** P0 documental encontrou arquitetura suficiente para definir uma direção, mas não para começar P1. A recomendação é preservar LangGraph + Napse Core + Chavess adapter como baseline e tratar Deep Agents como experimento comparativo, não como escolha já feita. Nenhum código, dependência ou configuração de runtime foi alterado nesta etapa.

## Referências externas

- Deep Agents overview: https://docs.langchain.com/oss/python/deepagents/overview
- Deep Agents architecture: https://github.com/langchain-ai/deepagents/blob/main/libs/ARCHITECTURE.md
- LangGraph persistence: https://docs.langchain.com/oss/python/langgraph/persistence
- ADR-0006 no Snapshot: https://github.com/gabriel-slchaves/snapshot/blob/main/napse/naf-sdk/Naf-Sdk/docs/adr/ADR-0006-langgraph-coding-agent.md
- NAF master prompt: https://github.com/gabriel-slchaves/snapshot/blob/main/napse/naf-sdk/Naf-Sdk/docs/prompts/NAF_SDK_MASTER_PROMPT.md


## 9. Cobertura das fontes externas de autoridade

A tentativa de localizar no Notion as páginas canônicas citadas pelo master prompt (`NAF SDK — PRD`, `NAF SDK — Especificação Técnica`, `Arquitetura Técnica`, `Napse Core/NOF`) não retornou páginas correspondentes. A busca encontrou apenas uma página genérica "Welcome to Notion" para uma consulta mais ampla. Isso não prova que as páginas não existam; prova apenas que não estão acessíveis/indexadas pela conexão consultada nesta sessão.

Não há ferramenta Linear exposta na conexão disponível nesta sessão. Portanto, NAPSE-30, NAPSE-15 e os comentários/decisões das issues não foram verificados.

**Implicação:** o relatório P0 é uma reconciliação documental do conteúdo versionado no Snapshot e da documentação pública atual do LangChain. Não substitui o state-sync com Notion/Linear exigido pelo próprio NAF. As decisões de produto/arquitetura que dependem dessas fontes permanecem pendentes de confirmação.

