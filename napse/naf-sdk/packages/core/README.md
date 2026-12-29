# `packages/core` (`naf-sdk`)

Kernel do NAF: contratos, runtime LangGraph, NAF Memory e (futuramente) Kernel Services. Reescrito em 2026-06-09.

## Conteúdo real

- `contracts/` — Pydantic models canônicos (AgentSpec, WorkflowDefinition, MemoryItem, Event, EvalManifest…). `AgentScope` codex/claude sai do contrato público em M1.
- `memory/` — **o subsistema completo**: store (Postgres SoT + in-memory fallback), hybrid search, context pack governado, embeddings, policies, chunker, factory por env.
- `runtime/` — echo graph (F0), 6 dynamic workflow patterns determinísticos (`patterns.py`) e o **Coordinator** (`coding_agent/` — build-time, roteia Codex/Claude; sem LLM até M2).
- `observability/` — `TraceProvider` neutro + Noop; `LangfuseTraceProvider` em M3.
- `control_plane/` — fixtures de demo; **move para `demo/` em M1** (nunca em superfície canônica sem rótulo).
- `llm/` — provider OpenRouter + roteamento por custo (`model-routing.yaml`); **entra em M2**.
- `services/` (futuro, pós-60d — NAPSE-26) — Kernel Services: Context, Memory, Search, Tooling, Audit, Policy (ex-"SDK skills"). Scheduler adiado.

## Princípios

- Determinístico no runtime; diferenciação na camada operacional.
- **Barato por default**: toda chamada LLM roteada por `task_class` com teto de custo.
- Persistência: Postgres(+pgvector) + Redis no default; Qdrant/Neo4j opt-in por env.
- Honestidade de estado: demo rotulado; eval que não pode reprovar não é eval.

## Status

Plano vivo: roadmap 60 dias M1–M7 (Jira `NAF — Kernel & MVP`; PRD no Confluence).
