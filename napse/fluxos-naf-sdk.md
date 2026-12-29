# NAF SDK — Mapa de Fluxos

> Complemento do `diagnostico-naf-sdk.md`. Cada fluxo indica status comprovado no código, onde mora, e o gap até a versão real.

Legenda: ✅ implementado · 🟡 parcial · 📄 documentado, não implementado · ⬜ inexistente

---

## 1. Fluxos que EXISTEM hoje (executáveis)

### F-01 · Indexação e busca de memória ✅
```
repo files → graphify (graphify/repository.py)
          → MemoryItem[] (naf memory index → .napse/memory/manifests/local-memory.json)
          → busca local (InMemoryMemoryStore.search)
          → ou remota: Postgres ILIKE → Qdrant (se env) → Neo4j 1-hop (se env)
            (memory/search.py::hybrid_search, dedupe, cap por limit)
```
Gap: embeddings default são hashing determinístico — busca "semântica" só vira semântica com `NAF_EMBEDDINGS_URL` configurada.

### F-02 · Missão do coordenador de código ✅ (determinístico, sem trabalho real)
```
naf mission run mission.yaml
 → mission_ingress (lock Redis opcional)
 → understand_scope (keywords → codex|claude|shared)
 → graphify_context (escreve .napse/context/repo-graph.json)
 → retrieve_memory (valida cache ativo + hybrid_search)
 → build_context_pack (classifica por trust/status → .napse/context/context-packs/)
 → codex_worker (retorna plano FIXO) | claude_worker (escreve handoff)
 → run_evals (checks de presença de chave — sempre passa se grafo rodou)
 → write_episode_memory (Postgres + Qdrant + Neo4j best-effort)
```
Gap: workers não executam nada; evals não medem nada.

### F-03 · Leitura de control plane ✅ (dados fake)
```
GET /v1/{agents,workflows,agenda/events,events,chat/*,connectors,evals/manifests}
 → control_plane/catalog.py (fixtures hardcoded)
CLI naf {agents,workflows,agenda,events,chat,tools,eval} list → mesmas fixtures
```
Gap: nenhuma persistência; tudo ficção.

### F-04 · Leitura de memória via REST ✅
```
GET /v1/memory/search → build_memory_store(env) → Postgres ou fallback
GET /v1/memory/{context-packs,episodes,validation-reports} → lê .napse/*.json
```

### F-05 · CI de qualidade ✅
```
PR → branch gate → repository-map gate → skill choreography gate
   → ruff format/check → pyright → pytest unit+cov → contract REST↔MCP
   → compose up (6+ serviços) → curl /health → down
```
Gap: jobs rls-tenant-isolation, e2e_agent e evals estão comentados no ci.yml.

---

## 2. Fluxos PARCIAIS 🟡

| Fluxo | O que existe | O que falta |
|---|---|---|
| Memória 4 stores | Adapters Qdrant/Redis/Neo4j + fallbacks + teste integração skip-if-down | Uso real de grafo; embeddings semânticos por default; RLS além de `naf_memory_items` |
| Context pack governado | Construção + classificação trust/stale/quarentena | Consumidor real (worker que execute sob o pack) |
| Multi-tenant | RLS com FORCE em 1 tabela; `app.tenant_id` por sessão | Workspace, auth, RLS nas demais tabelas (que nem existem), onboarding |
| Frontend control plane | Páginas Next completas | Conexão com API (tudo em `src/lib/mocks/*`) |

---

## 3. Fluxos DOCUMENTADOS e não implementados 📄

(fontes: master prompt §5-7, product.md, architecture.md)

1. **Auth + tenancy (F1)** — Workspace, RBAC, auth própria. Zero código.
2. **CRUD de Agents/Sessions/Messages (F2)** — nenhuma rota de escrita em toda a API.
3. **SDK Skills como unidades (F4)** — Memory/Context/Search/Tooling/Audit/Policy. A lógica existe espalhada em `memory/*`, mas não como skills plugáveis.
4. **Workflow/Step runner (F4)** — `/v1/workflows/{id}/run` não existe; patterns nunca recebem LLM.
5. **MCP inbound real** — `apps/mcp` é descritor; nenhum servidor escuta.
6. **MCP outbound (ToolingSkill)** — inexistente.
7. **Observabilidade Langfuse (F6)** — compose sobe a stack; código emite zero traces.
8. **State-sync Notion↔Linear↔código** — manual hoje (feito pelos próprios agentes em sessão); adapter `notion_service/` do napse-core não existe.
9. **Agente knowledge-management (F8)** — README bloqueado por NOF vazio no Notion.
10. **Evals executáveis** — manifests YAML em `.napse/evals/` listam nomes de casos; nenhum runner.

---

## 4. Fluxos IMPLÍCITOS que a visão exige (ninguém escreveu) ⬜

| Fluxo | Por que é inevitável | Primeiro artefato necessário |
|---|---|---|
| **Roteamento de modelo por custo** | Sua tese: barato por default, caro só em alto valor | `model-routing.yaml` (tarefa → modelo → fallback → teto de custo) + provider OpenRouter |
| **Webhook/ingestão de eventos** | Qualquer canal (WhatsApp, Stripe, Firecrawl) entra por POST | Primeiro endpoint POST autenticado + fila |
| **Aprovação humana (HITL)** | Mandatório p/ saúde e p/ ações sensíveis do seu próprio processo | Contrato `ApprovalRequest` + estado `waiting_approval` no run |
| **Execução assíncrona real** | `apps/worker` é wrapper síncrono | Loop de consumo (Redis stream já está na arquitetura) |
| **Versionamento de agente/grafo** | "criação, versionamento e observação de agentes" da sua visão | `version` já existe em WorkflowDefinition; falta persistir e diffar |
| **Billing/medição de uso** | Pré-condição de produto recorrente | Contador de tokens/custo por tenant (depende de trace real) |

---

## 5. Fluxos-alvo da visão de negócio — distância até o real

| Fluxo-alvo | Status | Distância (dependências mínimas) |
|---|---|---|
| Atendimento por chat | fixture (`catalog.py` + página mock) | LLM provider → Session/Message persistidos → 1 canal real → streaming |
| Triagem | ⬜ | classify_and_act já existe como topologia; falta LLM + caso de uso |
| Agenda (Calendar) | contrato `AgendaEvent` + fixture | scheduler (adiado ok) → conector Google → HITL |
| Documentos (Drive) | ⬜ | conector + ingestão p/ memória (chunker já existe) |
| Financeiro recorrente (Asaas/Stripe) | ⬜ | webhook + billing + HITL; pertence a vertical, não ao kernel |
| Relatórios | fixture (`wf_financeiro`) | workflow runner + fonte de dados real |
| Benchmark/Firecrawl | ⬜ | conector + agendamento + memória (a base de retrieval já serve) |
| Gestão de conhecimento (Obsidian-like) | bloqueado (NOF vazio) | é o melhor candidato a 1º dogfooding: usa só memória+LLM, sem canal externo |
| Observabilidade | Noop | adapter Langfuse sobre TraceProvider (interface pronta) |
| Governança de dados | parcial (trust levels, RLS 1 tabela) | RLS total + retenção + criptografia |

---

## 6. Diagrama-resumo: o sistema real vs. a fachada

```mermaid
flowchart LR
  subgraph REAL["Camada real (funciona)"]
    G[graphify] --> M[NAF Memory<br/>Postgres+RLS / Qdrant / Redis / Neo4j]
    M --> H[hybrid_search]
    H --> CP[context_pack]
    CP --> CA[coding_agent graph<br/>determinístico]
    CA --> EP[episódios .napse]
  end

  subgraph FACHADA["Camada de fachada (fixtures)"]
    CAT[control_plane/catalog.py] --> API[/v1/* GET/]
    CAT --> CLI[naf *]
    CAT --> MCPD[descritores MCP<br/>sem servidor]
    MOCK[apps/web mocks TS] --> WEB[páginas Next]
  end

  subgraph AUSENTE["Não existe"]
    LLM[provider LLM/OpenRouter]
    AUTH[auth + workspace]
    RUN[workflow runner]
    OBS[Langfuse wiring]
    POST[qualquer endpoint de escrita]
  end

  API -.não conecta.- WEB
  CA -.não chama.- LLM
```

O trabalho dos próximos 60 dias é mover caixas de AUSENTE para REAL e drenar a FACHADA — nunca o contrário.
