# NAF-MEMORY-SYSTEM.md — Definição final do NAF como sistema de memória operacional

## 1. Teste da tese

**Tese proposta:** "o NAF é o sistema operacional de memória e controle da operação agentic da Napse."

**Veredito: direcionalmente certa, com duas correções.** (1) "Sistema operacional" promete scheduler/kernel maduro que não existe e reabre a colisão com CortexOS/"Napse OS" — o termo certo é **sistema de memória e governança**, não OS. (2) "Controle" precisa de definição operacional: controle = decidir **quem lê, quem escreve, o que vale, quanto custa e quando um humano entra**.

**Definição refinada (canônica):**
> **O NAF é o sistema de memória operacional e governança de execução da Napse: captura a operação como eventos, consolida em memória governada de quatro tipos, e controla como agentes leem, escrevem, gastam e agem sobre ela — com proveniência, evals, custo e aprovação humana como portas.**

**Por que a hipótese é mais que retórica — o código já votou nela (FATO):** na auditoria de 06-09, o único subsistema completo do repo é a memória — e não uma memória qualquer: `MemoryItem` tem `trust_level` (6 níveis), `status` com quarentena, `scope` system/tenant, `source_hash` para versionamento por origem, `valid_from/until` para frescor, RLS por tenant, validação de memória ativa (missões concluídas saem do retrieval) e context packs que classificam o que entra no contexto. Isso não é RAG; é governança de conhecimento. O NAF "agent framework" sem LLM era constrangedor; o NAF "sistema de memória governada" já é o melhor pedaço da empresa.

## 2. Módulos (7)

| Módulo | Função | Estado |
|---|---|---|
| **Capture** | operação→eventos (webhooks, conversas, missões, integrações MCP) | parcial (.napse + memória); eventos de negócio em M3+ |
| **Memory** | 4 tipos sobre os stores; escrita governada | semântica+episódica ✅; procedimental espalhada; analítica ❌ |
| **Consolidation** | episódico→semântico; repetição→procedimental; eventos→analítico | manual hoje (regra dos 3 hits); agente curador pós-M5 |
| **Context** | context packs com orçamento, trust e citação | ✅ |
| **Execution** | LangGraph patterns + roteamento de custo + tool dispatch | topologias ✅; LLM/custo M2 |
| **Governance** | policies, autonomia A0–A3, evals, HITL, auditoria | políticas YAML ✅; eval runner M5; autonomia: nova |
| **Observability** | traces, custo por run, drift | M3 |

## 3. Tipos de memória — bancos e estruturas

| Tipo | Conteúdo | Estrutura default | Opt-in |
|---|---|---|---|
| **Semântica** | fatos, decisões, docs, conhecimento com trust level | Postgres (`naf_memory_items` + pgvector) | Qdrant (volume), Neo4j (relações reais) |
| **Episódica** | runs, atendimentos, missões: o que aconteceu, com quem, resultado | Postgres (episodes JSONB) + `.napse/memory/episodes` | — |
| **Procedimental** | playbooks, templates, prompts, skills versionadas | Git (versão!) + registro no Postgres | — |
| **Analítica** | eventos agregados, custo, scorecards, séries | Postgres (`naf_events`) → views | warehouse só com volume |
| curto prazo | sessão, locks, fila | Redis | — |

**Decisão de banco mantida (06-09):** Postgres+Redis no caminho default; Qdrant/Neo4j por env, revisão com dados em D+56. Memória procedimental **versiona em Git** — prompt e playbook são código.

## 4. Consolidação (o loop que transforma repetição em ativo)

```
evento/run → EPISÓDIO (sempre, automático)
episódios similares (≥3) → candidato SEMÂNTICO (resumo c/ trust=generated_candidate)
   → validação humana/eval → trust=validated_decision → entra em context packs
procedimento repetido (≥3) → PLAYBOOK → template → SKILL (com eval própria)
eventos → AGREGADOS analíticos → scorecards → realimentam policies e routing
```
Regras duras: consolidação **nunca** promove `generated_candidate`→`validated` sem gate (humano ou eval); item derrotado vira `deprecated`, não é apagado (auditoria); toda promoção emite `memory.promoted`.

## 5. Gates obrigatórios

1. **Escrita**: só agentes/papéis com permissão de escrita por tipo+escopo; tudo com proveniência (source, hash, autor).
2. **Leitura**: filtro por tenant (RLS), scope, status (quarentena nunca), trust mínimo por uso (codegen/decisão flags já existem no contrato).
3. **Promoção**: evidência ≥3 + dono + eval.
4. **Custo**: toda leitura LLM-mediada passa pelo model-routing com teto.
5. **Frescor**: `valid_until`/verificação periódica; vencido vira stale e sai do default.
6. **HITL**: matriz de autonomia define o que exige aprovação (MISSING-PAGES/08).
7. **Eval**: agente que escreve memória tem eval de não-contaminação (não inventa fato, não promove opinião).

## 6. Trade-offs assumidos

- **Governança custa latência e atrito** vs RAG ingênuo — aceito: o produto é confiança.
- **Postgres-first** sacrifica recall vetorial máximo por simplicidade operacional — reversível por env.
- **Consolidação semi-manual no início** (curador humano) vs automática — automática sem eval = contaminação.
- **Versionar procedimental em Git** separa memória em 2 sistemas — aceito: prompt sem diff é risco.

## 7. Como NÃO virar wrapper de RAG nem builder genérico

Anti-RAG: proveniência+trust+quarentena+escopo+frescor+promoção com gate+evals de groundedness — um wrapper não tem nenhum. Anti-builder: o NAF não vende canvas; vende **operação coberta com memória que aprende**; UI low-code só pós-produto, se um dia. Teste mensal: *"que decisão o sistema tomou melhor este mês porque lembrou de algo que humano esqueceria?"* — sem resposta, voltamos a ser wrapper.
