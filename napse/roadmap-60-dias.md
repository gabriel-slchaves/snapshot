# NAF SDK — Roadmap 60 dias (opção equilibrada)

> **Status em 2026-07-23: substituído para planejamento ativo.** Este documento
> permanece como referência histórica de uma hipótese orientada a implementação.
> O roadmap vigente é `roadmap-operacional.md`, que recoloca a Napse em Strategy
> Assessment e não fixa stack ou reescrita antes do Gate G0.

> Premissas: 1 humano + Codex + Claude Code; repo atual em `main`; sem novas frentes fora deste plano.
> Critério de sucesso único do período: **"existe um agente que chama um modelo, usa a memória, aparece no Langfuse e passa num eval que poderia reprovar."**
> Regra de corte: nada novo entra em API/MCP/CLI/web sem backend real por trás.

---

## Semana 1 — Honestidade do repositório (limpeza, sem feature)

Objetivo: nenhuma superfície canônica serve ficção sem rótulo.

- [ ] Mover `control_plane/catalog.py` para `naf_sdk/demo/` ou prefixar rotas com `/v1/demo/*`; atualizar descritores MCP e CLI na mesma direção.
- [ ] Trocar `EvalStatus.PASSING` das fixtures por `MISSING`; `naf eval run` passa a retornar exit 2 com "not implemented".
- [ ] Remover `AgentScope.CODEX/CLAUDE` do contrato público `MemoryItem` (mover para metadata ou enum do napse-core). Migração simples: payload JSONB tolera.
- [ ] Comentar os 4 serviços Langfuse/ClickHouse/MinIO do compose default (perfil `observability` opcional do compose).
- [ ] `NAF_NEO4J_URL` e `NAF_QDRANT_URL` vazios por default no `.env.example`; stores viram opt-in.
- [ ] Remover o gate `repository-map` do CI (ou gerá-lo automaticamente via `naf graphify` no próprio job).
- Entregável: PR "honest baseline". Gates existentes continuam verdes.

## Semana 2 — Provider LLM + roteamento de custo

Objetivo: a primeira chamada de modelo do repositório.

- [ ] `naf_sdk/llm/provider.py`: Protocol `LLMProvider` + `OpenRouterProvider` (httpx, retries simples, timeout).
- [ ] `model-routing.yaml` versionado: `task_class → model_default (barato) → escalation_model → max_usd_per_run`. Loader + validação.
- [ ] Conectar provider ao pattern `classify_and_act` (primeiro pattern com LLM injetado).
- [ ] Teste unit com transport fake; teste de integração marcado `evals` com modelo gratuito/barato (ex.: roteado via openrouter/auto com teto).
- Entregável: `naf run-pattern classify --input "..."` funcionando contra modelo real barato.

## Semana 3 — Observabilidade viva

Objetivo: cada chamada LLM visível.

- [ ] `LangfuseTraceProvider` implementando o `TraceProvider` existente (interface já pronta em `observability/trace.py`).
- [ ] Instrumentar provider LLM + nós do grafo (span por nó, custo/tokens como atributos).
- [ ] Reativar Langfuse no compose (perfil); validar trace ponta a ponta local.
- [ ] Contador de custo por run persistido como `Event` — cria a primeira tabela `naf_events` (migration 0004) e o primeiro write real fora da memória.
- Entregável: screenshot de trace no Langfuse com custo, anexado no Linear.

## Semana 4 — Primeiro agente real (dogfooding: gestão de conhecimento mínima)

Objetivo: substituir o stub por comportamento. Escolha do caso: **Q&A sobre a base `.napse`/docs via memória** — não depende de canal externo, NOF do Notion nem conectores; usa exatamente o que já está pronto (chunker, hybrid_search, context_pack).

- [ ] Grafo `knowledge_qa`: pergunta → retrieve (hybrid_search) → context_pack → LLM (modelo barato) → resposta com citações de `source_path`.
- [ ] Endpoint **POST** `/v1/agents/knowledge-qa/ask` (primeiro endpoint de escrita/execução) — sem auth ainda, atrás de flag `NAF_INTERNAL_ONLY=true`.
- [ ] Persistir Session/Message mínimos (migration 0005: `naf_sessions`, `naf_messages`) — começa o modelo de entidades real.
- Entregável: você faz uma pergunta sobre a arquitetura no terminal/HTTP e recebe resposta citando arquivos do repo.

## Semanas 5–6 — Evals que podem reprovar + embeddings reais

Objetivo: o gate "eval obrigatório por agente" vira verdade pela primeira vez.

- [ ] Runner de evals mínimo em `napse-core` (ou `naf_sdk/evals/`): lê manifest YAML, executa casos contra o grafo, compara com baseline, exit code real.
- [ ] 15–25 casos para `knowledge_qa`: groundedness (cita fonte certa), recusa quando não sabe, não vaza conteúdo quarentenado (o trust model já suporta isso).
- [ ] Baseline versionado em `.napse/evals/baselines/knowledge-qa/`; job `evals` descomentado no CI (rodando com modelo barato, budget capped).
- [ ] Configurar `NAF_EMBEDDINGS_URL` com endpoint barato (ou local) e medir recall vs hashing default — decisão registrada em ADR.
- Entregável: CI vermelho quando um caso de eval falha. Provar isso quebrando de propósito uma vez.

## Semanas 7–8 — Auth + Workspace (F1 de verdade)

Objetivo: pré-condição de qualquer multi-tenant/produto.

- [ ] Migrations: `workspaces`, `users`, `api_keys` (hash), RLS em todas as tabelas novas seguindo o padrão da 0003.
- [ ] Middleware FastAPI: API key → workspace → `SET app.tenant_id` (o mecanismo já existe no `PostgresMemoryStore._connect`; generalizar para a conexão da API).
- [ ] Job `rls-tenant-isolation` descomentado no CI usando o teste de integração existente como base.
- [ ] Tirar `NAF_INTERNAL_ONLY` do endpoint do agente; agora exige API key.
- Entregável: dois workspaces no mesmo banco sem vazamento, provado por teste de CI.

## Semanas 8–9 (paralelo Claude) — MCP server real + frontend conectado

- [ ] `apps/mcp`: FastMCP servindo os descritores existentes de `tools.py` (a derivação por operation ID já está pronta; é binding, não redesign). Superfície `interna` primeiro: `napse_search_memory`, `napse_list_memory_episodes`, + `napse_ask_knowledge` novo.
- [ ] Registrar o MCP no seu Claude Code/Cowork e **usar no próprio desenvolvimento** — dogfooding verdadeiro do inbound.
- [ ] Frontend (lane Claude): página Memory e página Logs trocam mocks por fetch real de `/v1/memory/*` e `/v1/events`; demais páginas ficam atrás de badge "demo".
- Entregável: você consulta a memória do NAF de dentro do Claude via MCP.

## Semanas 9–10 (sobra/buffer) — Consolidação e decisão de rumo

- [ ] Atualizar master prompt e `.napse/context/*` para refletir o que existe (a dívida inversa: docs hoje prometem demais).
- [ ] ADR: destino dos 4 stores com dados de uso reais (Neo4j ganhou caso de uso? Qdrant com embeddings reais melhorou recall?).
- [ ] Retro de custo: tokens gastos por semana × valor — primeira validação empírica da tese "barato por default".
- [ ] Só então: decidir o próximo trimestre (workflow runner F4 vs conector Notion vs aprofundar knowledge agent).

---

## O que NÃO entra nestes 60 dias (recusar ativamente)

WhatsApp/Evolution, Asaas/Stripe, Firecrawl, Google Calendar/Drive, scheduler, builder visual low-code, qualquer código de CortexOS/MedCortex, novas páginas de frontend, novos contratos de chat/agenda. Cada um desses só fica mais barato de construir depois que agente+auth+evals existirem.

## Riscos do plano e mitigação

| Risco | Mitigação |
|---|---|
| Processo `.napse` consumir as semanas (retrospectiva mostra que consome) | Checkpoint reduzido a 10 linhas por sessão durante os 60 dias; nada de reconciliação Linear/Notion manual em semana de entrega |
| Eval runner virar projeto infinito | Cap: runner = 1 arquivo, casos = YAML, comparação = exact/contains/LLM-judge simples. Sem framework |
| Tentação de "já que estou aqui" nas superfícies | Regra de corte no topo deste arquivo; revisar em todo PR |
| Custo LLM no CI | Modelo barato + cache de respostas + budget por run no routing.yaml |

## Marcos verificáveis

- **D+7**: repo honesto (nenhum PASSING fake, fixtures rotuladas).
- **D+14**: primeira chamada LLM real merged.
- **D+21**: trace com custo no Langfuse.
- **D+30**: agente knowledge-qa respondendo com citações.
- **D+42**: CI capaz de reprovar por eval.
- **D+56**: dois tenants isolados por RLS + MCP server consumível.
- **D+60**: ADR de rumo do próximo trimestre baseado em dados de uso, não em visão.
