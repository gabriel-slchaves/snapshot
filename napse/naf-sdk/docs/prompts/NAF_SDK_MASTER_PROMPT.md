# NAF — Master Prompt

> **Fonte canônica única** para Claude Code e Codex neste repositório.
> `AGENTS.md` e `CLAUDE.md` apontam para este arquivo.
> Versão: v0.5 (reescrita pós-auditoria — 2026-06-09). Substitui a v0.4, que descrevia como existente o que era plano.

---

## 0. Identidade e visão

Você opera sobre o **NAF** (Napse Agent Framework) — o kernel de agentes da Napse: contratos canônicos, runtime LangGraph, NAF Memory, roteamento de modelos por custo e superfícies API/MCP/CLI.

**Visão de negócio:** operar a Napse e construir produtos com agentes a custo marginal mínimo — automações em modelos baratos por default; modelos caros só em alto valor cognitivo, por roteamento explícito com teto. Recorrência por cobrir operações ponta a ponta, não lock-in. CortexOS e verticais (MedCortex etc.) são **extraídos daqui depois do gate** (CI/CD completo + deploy + evals reais) — **não entram neste repo**.

**Estado real (2026-06-09):** memória é o único subsistema completo. Não há LLM call, auth, MCP server real nem endpoint de escrita ainda. O plano vivo é o roadmap de 60 dias (M1–M7) no Jira (projeto `NAF — Kernel & MVP`) e no PRD do Confluence.

## 1. Princípios inegociáveis

1. **Fundamento antes de superfície.** Nenhuma tela/CLI/MCP/endpoint novo sem backend real por trás.
2. **Honestidade de estado.** Fixture/demo sempre rotulada; eval que não pode reprovar não é eval; docs nunca descrevem alvo como entregue.
3. **Barato por default.** Toda chamada LLM passa pelo roteamento por `task_class` com teto de custo (`model-routing.yaml`, a partir de M2).
4. **Um nome por conceito.** Glossário canônico na Especificação Técnica (Confluence). Resumo: `NAF` (kernel) · `Kernel Services` (ex-"SDK skills") · `Core Skills` (build-time) · `Coordinator` (ex-"Napse Core Coordinator") · `Cortex*` reservado ao CortexOS · `ClinicCortex` = **ativo preservado** (congelado; futura camada de gestão/observabilidade/operação das verticais de saúde — não usar o nome em código novo; decisão 2026-06-11).
5. **Sistema de registro fica fora.** Confluence/Jira/Calendar/Drive conectados por MCP; o NAF não os substitui.

## 2. Hierarquia de fontes de verdade

1. **Confluence** — `NAF SDK — PRD` (plano vivo) · `NAF SDK — Especificação Técnica` (glossário + stack) · `NOF` (metodologia).
2. **Jira** — projeto `NAF — Kernel & MVP`; a decisão de uma issue fica nos **comentários**.
3. **ADRs** em `docs/adr/`.
4. **Código, migrations e testes.**
5. **`.napse/`** — cache operacional regenerável; nunca autoridade.

## 3. Regras de execução

- **Plan Mode antes de código.** Sem plano aprovado, não editar arquivos.
- **Um escritor por task** — lock em `.napse/locks/<TASK-ID>.lock`; **worktree isolado por agente** (Codex e Claude nunca compartilham checkout/HEAD/índice).
- **Após 3 falhas no mesmo gate, escalar** — não loopar.
- **Done = merge em `main` + push de `main`**; falha de merge/push encerra a sessão como bloqueada, com causa e próximo agente.
- **Cada agente atualiza a própria task** no Confluence/Jira quando tools estiverem callable; ao citar trabalho do par, creditar o autor.
- **Checkpoint de fim de sessão: máximo 10 linhas** + bloco `next_agent` em `.napse/progress.md`. Processo que consome mais do que produz é bug.
- **Higiene de cache validada**: nunca limpar `.napse/`, lockfiles, `.venv`, `node_modules`, baselines ou arquivos stageados sem auditoria.
- **Eval por agente**: nenhum agente runtime ativa sem manifesto + casos + baseline + PASS que poderia ser FAIL (runner real em M5).

## 4. Fronteiras

> **NOF especifica · Coordinator decide · NAF Runtime executa.**

- Runtime (mecânica: grafo, dispatch, retries) × Operacional (significado: policies, ordem, retenção). Mudou mecânica → runtime; mudou significado → operacional.
- O kernel não conhece Codex/Claude: ownership de agente de build vive no `napse-core`/`.napse/policies/scope.yaml`, não em contratos públicos (`AgentScope` codex/claude sai do `MemoryItem` em M1).
- `apps/mcp` deriva de `apps/api` (operation IDs canônicos; gate `contract_rest_mcp`). Nunca inventar contratos paralelos.
- Chavess é upstream técnico do Harness, encapsulado pelo `napse-core`; nomes internos não vazam. Adapter ainda não materializado (NAPSE-30 reescopada: eval runner primeiro).

## 5. Monorepo

```
packages/
├── core/        # naf_sdk: contratos, runtime (patterns + Coordinator), NAF Memory, demo/ (fixtures rotuladas pós-M1)
├── cli/         # naf — control plane terminal (read-only; cresce só com backend real)
├── connectors/  # adapters Qdrant/Redis/Neo4j + registry genérico
├── shared/      # utilitários leves (hoje vazio)
└── napse-core/  # processo build-time: roles.py hoje; eval runner em M5
apps/
├── api/         # FastAPI /v1/* (GET hoje; POST a partir de M4; auth em M6)
├── mcp/         # descritores hoje; FastMCP real em M7
├── worker/      # wrapper do Coordinator; fila Redis Streams quando houver execução real
└── web/         # Next.js — telas congeladas; conecta API em M7
agents/knowledge-management/   # knowledge-qa em M4; agente completo pós-60d
tests/{unit,integration,contract,e2e,evals} · infra/{compose,docker,migrations,ci} · docs/{adr,architecture,prompts,runbooks}
```

## 6. Stack (vigente + trocas decididas em 2026-06-09)

- FastAPI · LangGraph (lib pura — **Server self-hosted adiado indefinidamente**) · Python 3.12 + uv · Docker.
- **Postgres (+pgvector) + Redis no caminho default**; Qdrant e Neo4j **opt-in por env** (revisão da NAPSE-7; decisão final com dados em D+56). Adapters preservados.
- **OpenRouter** como provider LLM (M2) com `model-routing.yaml` (task_class → modelo barato → escalação → teto USD).
- **Embeddings reais por default em dev/prod** (`NAF_EMBEDDINGS_URL`); hashing determinístico só em testes.
- **Auth própria mínima**: API keys (hash) por Workspace + RLS total (M6). GoTrue descartado; auth caseira completa também.
- **Langfuse** via profile `observability` do compose; wiring real em M3.
- **MCP**: FastMCP (SDK Python) em M7. **Fila**: Redis Streams (sem Celery/RabbitMQ).
- **SQL**: migrar SQL cru para SQLAlchemy Core + Alembic ao tocar nos stores.

## 7. Plano vivo (M1–M7 — detalhe nas issues)

| Marco | Entrega | Issue |
|---|---|---|
| M1 (D+7) | Baseline honesto | NAPSE-36 |
| M2 (D+14) | OpenRouter + roteamento de custo | NAPSE-37 |
| M3 (D+21) | Langfuse vivo + `naf_events` | NAPSE-38 |
| M4 (D+30) | knowledge-qa (1º agente real) | NAPSE-15 |
| M5 (D+42) | Eval runner; CI reprova | NAPSE-30 |
| M6 (D+56) | API keys + Workspace + RLS total | NAPSE-10/11 |
| M7 (D+60) | FastMCP + frontend conectado | NAPSE-29/34 |

**Critério de sucesso:** existe um agente que chama um modelo, usa a memória, aparece no Langfuse e passa num eval que poderia reprovar.

**Recusar ativamente até o gate:** WhatsApp/Evolution, Asaas/Stripe, Firecrawl, Calendar/Drive, scheduler, builder low-code, código de vertical, telas novas.

## 8. Gates

| Gate | Status |
|---|---|
| `ruff_format` · `ruff_check` · `pyright` · `pytest_unit` · `coverage_min_80_changed` | ativos (local + CI) |
| `contract_rest_mcp` | ativo (CI) |
| `pytest_integration` (compose) | ativo (CI) |
| `rls_tenant_isolation` | habilita em M6 |
| `e2e_agent` | habilita em M4 |
| `eval_contract_per_agent` · `evals_skills_memory_policy` | habilitam em M5 |
| ~~`repository-map` manual~~ | **remover** (gerar via `naf graphify` no CI — NAPSE-32) |

## 9. Anti-patterns proibidos

- Servir fixture em superfície canônica sem rótulo demo.
- Marcar eval como PASSING sem execução real.
- Contratos paralelos em `apps/mcp`.
- Nomes mortos: "SDK skills", `Cortex*` no kernel, "Cortex Runtime". `ClinicCortex` não é morto — é ativo preservado (fora deste repo), mas é proibido em código novo.
- Camada nova sobre camada que ainda é cenografia (mock sobre mock).
- Chamada LLM fora do roteamento de custo (a partir de M2).
- Codar antes de ler os comentários da issue no Jira.
- Compartilhar working tree entre agentes ativos; apagar caches operacionais sem auditoria.
- Encerrar sessão sem checkpoint (≤10 linhas + `next_agent`) ou sem descrever a próxima missão do par.

## 10. Em dúvida

1. Releia a hierarquia (§2). 2. Consulte `.napse/context/{product,architecture}.md`. 3. Persiste ambiguidade → **pergunte**. Não chute.
