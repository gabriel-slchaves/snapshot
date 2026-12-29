# Relatório de Alterações — Reescrita das fontes NAF (2026-06-09)

> Tudo que foi alterado no Notion, Linear e repositório para refletir a nova visão, com o racional de cada mudança. Complementa: `diagnostico-naf-sdk.md`, `fluxos-naf-sdk.md`. Fluxos visuais: `proximos-fluxos.html`.

---

## 1. Decisões transversais aplicadas em tudo

**Nomenclatura unificada (um nome por conceito):**

| Antes (redundante) | Agora (canônico) |
|---|---|
| "NAF SDK" / "NAF Kernel" | **NAF** (interno) · **Napse** (UI) |
| "SDK skills" (colidia com Core skills e docs/skills) | **Kernel Services** |
| "Napse Core skills" | **Core Skills** |
| "Napse Core Coordinator" / "Coding Coordinator" | **Coordinator** |
| "Cortex Runtime" no kernel | **NAF Runtime** |
| ClinicCortex, "Cortex Studio" | **mortos** (banner aplicado onde apareciam) |
| `Cortex*` (Agent/Memory/Flow/Context/Insight/Governance) | reservados ao **CortexOS** (futuro) |

**Princípios novos escritos nas fontes:** honestidade de estado (demo rotulado, eval que não pode reprovar não é eval) · fundamento antes de superfície · barato por default (roteamento por `task_class` com teto) · um nome por conceito · sistema de registro fica fora (Notion/Linear/Calendar/Drive via MCP).

**Trocas de stack propostas e registradas** (Espec Técnica §5 + comentário na NAPSE-7): Postgres(+pgvector)+Redis no default; Qdrant/Neo4j/Langfuse **opt-in**; LangGraph Server adiado (lib pura); embeddings reais por default; auth = API keys próprias (resolve divergência GoTrue × auth própria); FastMCP para o servidor MCP; fila via Redis Streams; SQL cru → SQLAlchemy Core; remover gate `repository-map` do CI; Neo4j com auth mesmo em dev; landing de marketing sai do kernel futuramente.

---

## 2. Notion — 9 páginas alteradas

| Página | Ação | O quê |
|---|---|---|
| **NOF (Napse Operation Framework)** | **escrita do zero** (estava vazia desde 06-04, bloqueando F8) | Definição completa: o que é, princípios, hierarquia de fontes, ciclo operacional, papéis, artefatos, o que NÃO é. Desbloqueia o pré-requisito da NAPSE-28 |
| **NAF SDK — PRD** | **reescrita total** | Visão de negócio explícita; estado real vs anterior (que descrevia plano como entrega); requisitos revisados; plano operativo M1–M7 substitui F0–F8 como plano vivo; cortes explícitos; critério de sucesso único |
| **NAF SDK — Especificação Técnica** | **reescrita total** | Glossário canônico (única fonte de nomes); camadas com coluna "estado real"; tabela stack vigente × trocas propostas; entidades com status de persistência; seção nova de roteamento de modelos; diários de sessão removidos (redundantes com Linear/progress.md) |
| **Napse Core** | **reescrita total** | Estado real (`roles.py` só); catálogo de 10 seções condensado em 1 tabela; Coordinator com nome único; ordem de materialização (eval runner primeiro); regra checkpoint ≤10 linhas |
| **NAF SDK (hub)** | **reescrita** | "O que é" preenchido (estava vazio); visão de negócio; links organizados em canônicos × histórico; database Times e subpáginas preservadas |
| **Veja um exemplo** | **reescrita total** | 7 exemplos concretos de agentes (knowledge-qa, triage, report-builder, benchmark-monitor, scheduling-assistant, knowledge-management, clinical-intake) com task_class/custo, workflow, tools, policies e eval que reprova; anatomia padrão; anti-exemplos |
| **Arquitetura Técnica** | **banner de reconciliação** (conteúdo preservado) | Marca a página como ALVO; corrige nomenclatura; aponta camadas sem código; registra revisão da stack e da auth |
| **Arquitetura da Empresa** | **banner de reconciliação** (conteúdo preservado) | ClinicCortex morto; Cortex Intelligence Layer = futuro sem código; aponta para PRD/Espec como fontes vigentes |
| Relatório Harness / Design System / Control Plane Progresso / Missão Claude / Boas práticas | **mantidas como histórico** (rotuladas no hub) | Não reescritas — são registros de sessão; estado vivo fica no Linear + `.napse/progress.md` |

**Sugestões de retirada (não executadas — decisão sua):** apagar/arquivar a página "ClinicCortex" e suas subpáginas de verticais antigas (conteúdo legado pré-decisão NAPSE-5); a página "Napse OS" está em branco (apagar ou definir); "Control Plane Progresso" pode ser arquivada quando o frontend conectar na API (M7).

---

## 3. Linear — 3 projetos + 17 issues

**Projetos:**

| Projeto | Ação |
|---|---|
| ~~NAF SDK — MVP~~ → **NAF — Kernel & MVP** | Renomeado; descrição = visão de negócio + tabela M1–M7 + cortes; estado → In Progress |
| **CortexOS — Kernel mínimo** | Descrição reescrita: deixou de se declarar "o único backend" (colidia com o NAF); agora é "extração futura, congelado até o gate". Sobram nele só NAPSE-12/13/16/21 |
| **Fundação — Decisões de arquitetura** | **Concluído** (4 decisões Done); nota de revisão da NAPSE-7 e esclarecimento da NAPSE-8 |

**Issues criadas (3):**

| Issue | Título |
|---|---|
| **NAPSE-36** | M1 — Baseline honesto (fixtures rotuladas, evals fake removidos, stores opt-in) |
| **NAPSE-37** | M2 — Provider LLM (OpenRouter) + roteamento de modelos por custo |
| **NAPSE-38** | M3 — Observabilidade viva (Langfuse + naf_events + custo por run) |

**Issues reescritas/movidas (11):**

| Issue | Mudança |
|---|---|
| NAPSE-9 | Movida CortexOS→NAF e **fechada (Done)** — bootstrap estava entregue em `main` desde F0 |
| NAPSE-10 | Movida p/ NAF; reescrita como **M6 — Workspace + RLS total** com subtarefas |
| NAPSE-11 | Movida p/ NAF; reescrita como **M6 — API keys + RBAC básico** (resolve GoTrue×própria) |
| NAPSE-14 | Movida p/ NAF; "MemoryCortex"→**NAF Memory dois planos + embeddings reais**; reconhece o que já está em `main` |
| NAPSE-15 | Movida p/ NAF; "AgentCortex"→**M4 — knowledge-qa**, o centro do roadmap |
| NAPSE-26 | "F4 Skills&Workflows"→**Kernel Services + Workflow runner (pós-60d)**; explica por que saiu dos 60 dias |
| NAPSE-27 | →**Contratos /v1 com escrita (pós-60d)**; não congelar shapes contra mocks |
| NAPSE-28 | Desbloqueada (NOF materializado); reescopo em 2 etapas via knowledge-qa |
| NAPSE-29 | →**M7 — FastMCP real**; estado honesto ("nada escuta hoje") |
| NAPSE-30 | **Reescopo maior**: napse-core → eval runner primeiro (M5); harness/Chavess adiados |
| NAPSE-31 | ToolingSkill→**ToolingService** (padrão Kernel Services); sequência expõe-antes-de-consumir |
| NAPSE-32 | CI/CD: subtarefas por marco + **remoção dos gates de atrito** (repository-map) |
| NAPSE-34 | Frontend: **congelar telas novas**; M7 conecta Memory/Logs/Chat; sugestão de tirar a landing do kernel |
| NAPSE-35 | CLI: read-only; comandos novos só com backend real |

**Dependências encadeadas:** NAPSE-36 → 37 → 38 → 15 → 30; 29 depende de 11; 31 depende de 29+11; 28 depende de 15+30+33.

**Intocadas (coerentes como futuro):** NAPSE-12, 13, 16, 21 (CortexOS), 17, 18, 19 (MedCortex), 22–25 (CortexOS Plataforma), 33 (adapter Notion), 5–8 (decisões Done; NAPSE-7 recebeu comentário de revisão).

---

## 4. Repositório — 8 arquivos .md reescritos

| Arquivo | Mudança |
|---|---|
| `docs/prompts/NAF_SDK_MASTER_PROMPT.md` | **v0.5** — visão de negócio no topo; estado real declarado; princípios inegociáveis; stack com trocas decididas; plano M1–M7; gates com status real (e o que remover); anti-patterns novos (fixture sem rótulo, eval fake, mock sobre mock, LLM fora do roteamento); checkpoint ≤10 linhas |
| `CLAUDE.md` / `AGENTS.md` | Sincronizados com a v0.5; regra de ouro corrigida (Coordinator, não AgentCortex); glossário "não confundir" atualizado |
| `.napse/context/product.md` | Visão de negócio, estado real, roadmap M1–M7, cortes, catálogo de agentes |
| `.napse/context/architecture.md` | Nomenclatura unificada, camadas com estado real, decisões de stack, entidades×persistência, plano de M1 para demo/AgentScope |
| `.napse/progress.md` | Checkpoint enxuto novo + `next_agent` = Codex em NAPSE-36 (M1) |
| `packages/napse-core/README.md` | Honesto: só roles.py; ordem de materialização (eval runner primeiro) |
| `agents/knowledge-management/README.md` | Duas etapas (knowledge-qa M4 → completo pós-60d); pré-requisito NOF marcado resolvido |
| `packages/core/README.md` | Conteúdo real por pasta; `llm/` e `services/` como futuros datados; princípios novos |

**Não alterado de propósito:** ADRs (registros históricos — decisões novas viram ADRs novos), código-fonte (`.py`, CI yml, compose — são execução do M1/NAPSE-36, exigem Plan Mode + lock por regra do próprio repo), docs/skills vendorizadas.

---

## 5. Roadmap atualizado por subtarefas

### M1 — Baseline honesto (D+7) · NAPSE-36 · ❗Urgent · **EXECUTADO em 2026-06-10 (working tree; gates locais + commit pendentes)**
1. ✅ `naf_sdk/demo/` criado como canônico; `control_plane/` virou shim deprecated (re-export) — **`git rm` dos shims fica para um PR posterior**, após migração completa de imports externos. Rotas demo movidas para `/v1/demo/*` com `"demo": true` no payload; operation IDs preservados (paridade REST↔MCP intacta). Imports de API/CLI/testes migrados para `naf_sdk.demo`.
2. ✅ Fixtures `PASSING`→`MISSING` **e `last_run_id` fabricados → `None`** (correção além do plano: status MISSING com run id era incoerente). `naf eval run` → exit 2 "not implemented — chega em M5".
3. ✅ `AgentScope` público agora = `SHARED/OPS/BUILD` — **desvio registrado:** em vez de mover codex/claude para metadata, criei o valor neutro `BUILD` no contrato e `BuildAgentScope` (codex/claude) em `napse_core.roles`; o grafo escreve memória de build sob `BUILD` (distinção codex/claude segue disponível como metadata de processo). Payloads JSONB legados continuam legíveis.
4. ✅ Compose com profiles em vez de comentários (melhor que o plano): `observability` (ClickHouse/MinIO/Langfuse×2), `vector` (Qdrant), `graph` (Neo4j). Default = api+postgres+redis.
5. ✅ `NAF_QDRANT_URL`/`NAF_NEO4J_URL` = `${VAR:-}` no compose e vazios no `.env.example` (nota: `*.env.example` está no .gitignore — atualização é local). **Neo4j com auth ligada** (`NEO4J_PASSWORD`, default dev explícito "change-me").
6. ✅ Gate `repository-map` removido do `ci.yml` (com comentário explicando) e da lista `naf gates`.
7. ⬜ Frontend: badge "demo" nas telas mock — **fica para a lane Claude/web** (NAPSE-34), não tocado neste slice backend.
8. Testes atualizados: `test_api_contract_routes` (URLs /v1/demo + asserts honestos), `test_cli` (eval run exit 2; `[demo]`; gates), `test_memory_store` (BUILD), `test_control_plane_catalog` e `test_public_contracts` (imports demo).
**Pendências do PR:** rodar gates locais (`uv run ruff format --check . && ruff check . && pyright && pytest -q`) — ambiente sandbox indisponível nesta sessão; `git rm` físico de `control_plane/` num follow-up; lock `.napse/locks/NAPSE-36.lock` sai no merge.

### M2 — LLM + roteamento (D+14) · NAPSE-37 · ❗Urgent · **PRÓXIMA TAREFA (planejada em 2026-06-10)**

> **Decisão nova do dono:** os *dynamic workflows* (6 padrões de `runtime/patterns.py`) fazem parte do repo **de maneira aplicada ao use case** — não ficam como biblioteca abstrata. Em M2 o `classify_and_act` ganha LLM aplicado ao caso real (triagem de pergunta/missão do knowledge-qa); em M4 os demais padrões entram conforme o caso pedir (`generate_and_filter`/`tournament` ficam reservados ao modo criativo/eval com promoção). Subtarefa adicionada à NAPSE-37.
1. `LLMProvider` Protocol + `OpenRouterProvider` (httpx, transport injetável)
2. `model-routing.yaml` + loader (task_class → default/escalation/teto USD)
3. Teto estourado ⇒ falha explícita; escalação gera evento
4. `classify_and_act` com LLM injetado
5. Teste fake + eval com modelo barato (budget capped)
6. Tokens/custo por chamada

### M3 — Observabilidade (D+21) · NAPSE-38 · ❗Urgent · bloqueada por M2
1. `LangfuseTraceProvider` sobre a interface existente
2. Spans em provider + nós de grafo (custo como atributo)
3. Langfuse via profile; trace E2E validado
4. Migration 0004 `naf_events` (RLS); custo por run persistido
5. Correlação trace↔missão↔episódio

### M4 — knowledge-qa (D+30) · NAPSE-15 · ❗Urgent · bloqueada por M2+M3
1. Grafo: pergunta → hybrid_search → context_pack → LLM → resposta com citações
2. "Não sei" sem fonte; quarentena nunca no contexto
3. Migrations `naf_sessions`/`naf_messages` (RLS) + persistência
4. `POST /v1/agents/knowledge-qa/ask` (flag interna até M6)
5. Descritor MCP + `naf ask`
6. Trace com custo

### M5 — Evals que reprovam (D+42) · NAPSE-30 · bloqueada por M4
1. Runner: manifesto YAML → casos → baseline → exit code (1 arquivo, sem framework)
2. Comparadores exact/contains/LLM-judge barato
3. 15–25 casos knowledge-qa (groundedness, recusa, quarentena)
4. Baseline versionado
5. Job CI `evals` + **prova de reprovação proposital**
6. `naf eval run` real

### M6 — Auth + tenancy (D+56) · NAPSE-10 + NAPSE-11
1. Migrations `workspaces`/`users`/`api_keys` com RLS FORCE
2. RLS retroativa em sessions/messages/events
3. Middleware: Bearer key → workspace → `SET app.tenant_id`
4. Papéis admin/agent/read; remover flag interna do knowledge-qa
5. Job CI `rls-tenant-isolation`; `naf auth create-key`

### M7 — MCP + frontend (D+60) · NAPSE-29 + NAPSE-34
1. FastMCP servindo descritores (superfície `interna`)
2. `napse_ask_knowledge` + auth por key
3. Registrar no Claude/Cowork (dogfooding inbound)
4. `/memory` e `/logs` com client real; `/chat` no knowledge-qa
5. ADR da stack de dados com números (manter/desligar Qdrant/Neo4j)

### Pós-60d (ordem)
NAPSE-26 (Kernel Services + runner) → NAPSE-27 (contratos escrita) → NAPSE-31 (outbound) → NAPSE-33 (Notion headless) → NAPSE-28 (knowledge-management completo) → **gate CortexOS** → MedCortex (NAPSE-17/18/19).

---

## 6. O que ficou aberto para sua decisão

1. Apagar/arquivar páginas legadas do Notion (ClinicCortex e verticais antigas, Napse OS em branco).
2. Execução do M1 no código (NAPSE-36) — handoff pronto em `.napse/progress.md`; exige Plan Mode + lock pelos próprios guardrails do repo.
3. Langfuse Cloud × self-host durante o dev (proposta: Cloud até existir dado sensível).
4. Quando houver site próprio, mover a landing de `apps/web` para fora do kernel.
