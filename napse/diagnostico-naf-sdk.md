# Diagnóstico NAF SDK — Auditoria de repositório

> Data: 2026-06-09 · Base: leitura direta do repositório `naf sdk` (branch `main`).
> **Adendo 2026-06-10 — M1 executado:** os achados da seção 7 (hotspots) nº 2, 3 (parcial), 4 (parcial) e 7a/c/d foram corrigidos no working tree (NAPSE-36): fixtures movidas para `naf_sdk/demo` e servidas só em `/v1/demo/*` com rótulo; manifests de eval não afirmam mais PASSING e `naf eval run` falha honestamente; `AgentScope` público perdeu codex/claude (→ `BUILD`; identidade de build vive em `napse_core.BuildAgentScope`); compose ganhou profiles (`observability`/`vector`/`graph`) com default Postgres+Redis; Neo4j com auth; gate `repository-map` removido do CI. Detalhe e desvios: `relatorio-alteracoes.md` §5/M1. Os demais achados (sem LLM, sem auth, MCP descritor, evals sem runner) permanecem válidos até M2–M7.
> Regra seguida: toda afirmação aponta evidência. Quando algo não existe no código, está escrito "não comprovado no repositório".

---

## 1. Síntese executiva (brutalmente honesta)

O NAF hoje é um **esqueleto contract-first muito bem documentado com um único subsistema real (memória) e zero capacidade de agente**. Não há uma chamada de LLM em todo o repositório. Não há autenticação. Não há um servidor MCP de verdade. O "framework de agentes" ainda não tem nenhum agente que pense.

O que existe de sólido: disciplina de contratos (Pydantic em `packages/core/src/naf_sdk/contracts/models.py`, teste de paridade REST↔MCP), o subsistema NAF Memory (Postgres como source of truth com RLS, busca híbrida com degradação graciosa), seis padrões LangGraph determinísticos testados, e um CI que roda lint/types/testes/compose de verdade.

O que existe de teatro: um control plane inteiro (API + MCP + CLI + frontend) servindo **fixtures hardcoded** que simulam agentes ativos, chats resolvidos com métricas inventadas ("248 atendimentos, 92% de resolução" em `control_plane/catalog.py`) e manifestos de eval marcados `PASSING` apontando para diretórios de casos que **não existem**. O sistema de evals — pilar central do master prompt — é, no código, um conjunto de checks booleanos que se auto-aprovam (`run_evals` em `runtime/coding_agent/graph.py`) e um comando de CLI que imprime "eval smoke passed" sem executar nada (`_eval_run` em `packages/cli/src/naf_cli/main.py:242`).

O desequilíbrio mais grave não é técnico, é de alocação: o aparato de **processo** (master prompt de 317 linhas, locks, handoffs Codex/Claude, gates de coreografia no CI, checkpoints `.napse/`) é maior e mais maduro que o **produto**. Você construiu uma fábrica sofisticada antes de decidir o que a primeira máquina produz.

A boa notícia: a documentação é coerente, as fronteiras estão bem pensadas no papel, o acoplamento com fornecedores é baixo, e o pedaço que existe (memória) tem qualidade real. A distância entre "isso" e "MedCortex em produção" é medida em fundações inteiras, não em features.

---

## 2. O que o NAF é hoje, objetivamente

Monorepo Python 3.12 + uv (workspace em `pyproject.toml`) com frontend Next.js. Inventário por evidência:

**`packages/core` (naf_sdk)** — o único pacote com substância:
- `contracts/models.py`: ~20 modelos Pydantic frozen (AgentSpec, WorkflowDefinition, MemoryItem, Event, EvalManifest, ChatThread, AgendaEvent...). Bem desenhados, `extra="forbid"`.
- `runtime/graph.py`: grafo echo ("proves the runtime works").
- `runtime/patterns.py`: 6 builders LangGraph determinísticos (classify_and_act, fanout_and_synthesize, adversarial_verification, generate_and_filter, tournament, loop_until_done). Recebem funções injetáveis; **nenhum LLM plugado**.
- `runtime/coding_agent/graph.py`: o "Napse Core Coordinator". Pipeline determinístico: ingress → classificação de escopo por keywords (`coding_agent/routing.py`) → graphify do repo → retrieval híbrido → context pack → worker. O `codex_worker` retorna **uma lista fixa de strings de plano**; o `claude_worker` escreve um arquivo de handoff. Nenhum trabalho real é executado.
- `memory/*`: a parte real. `store.py` (InMemory + PostgresMemoryStore JSONB com `SET ROLE` e `app.tenant_id` p/ RLS), `search.py` (híbrido relacional→vetor→grafo, best-effort), `embeddings.py` (default: **hashing bag-of-tokens determinístico**; HTTP OpenAI-compatible opcional via `NAF_EMBEDDINGS_URL`), `context_pack.py` (classificação por trust level/status), `factory.py` (composição via env com fallback in-memory).
- `control_plane/catalog.py`: **fixtures estáticas** — 4 agentes fake, 3 workflows fake, agenda fake, chat fake com diálogo roteirizado, eventos fake, manifestos de eval fake.
- `observability/trace.py`: Protocol `TraceProvider` + `NoopTraceProvider`. **Só isso.**

**`packages/connectors`**: adapters finos reais para Qdrant (HTTP stdlib), Redis (session cache + lock) e Neo4j (MERGE + travessia), com fallbacks in-memory; `registry.py` é um catálogo estático de 4 conectores, **todos `implementation_status="planned_adapter"`** — nenhum conector funcional.

**`packages/cli`**: argparse. Comandos úteis: `memory index/search`, `graphify`, `mission run` (invoca o grafo determinístico), `policy check` (verifica existência de 4 YAMLs). O resto imprime fixtures. `eval run` imprime sucesso hardcoded. `init` e `run` retornam "not executable in F0".

**`packages/napse-core`**: README ambicioso (harness, missions, state-sync, skills) + **um único arquivo de código**, `roles.py`, com um enum e 4 dataclasses. O Harness/NOF executável não existe. O próprio `.napse/progress.md` admite: "packages/napse-core ainda não implementa essas skills; contém README e roles.py".

**`packages/shared`**: vazio (`__init__.py`).

**`apps/api`**: FastAPI com ~16 endpoints, **todos GET, todos sem autenticação** (grep por auth/token/jwt em `apps/api/src`: zero ocorrências). Os endpoints de memória (`routes/memory.py`) leem o store real; os demais (`routes/contracts.py`) servem as fixtures do catálogo.

**`apps/mcp`**: **não é um servidor MCP**. `server.py` retorna um dict descritivo; `tools.py` define descritores estáticos "without adding an MCP SDK dependency yet" (docstring literal). Nada escuta, nada responde a um cliente MCP.

**`apps/worker`**: um arquivo que compõe o grafo do coding agent com memória configurada por env. Sem fila, sem loop, sem daemon, sem retries.

**`apps/web`**: Next.js 16 com landing page de marketing + páginas dashboard/agents/agenda/chat/integrations/workflows/memory/logs/settings — **todas alimentadas por `src/lib/mocks/*.ts`**. Não há client da API real no código de `main`.

**`agents/knowledge-management`**: README placeholder, explicitamente bloqueado ("NOF vazio no Notion").

**`infra`**: compose com Postgres, Redis, Qdrant, Neo4j **+ stack Langfuse completa (ClickHouse, MinIO, langfuse-web, langfuse-worker)**. Migrations: `0001` health check, `0002` memory_items, `0003` RLS em memory_items. **Não existem tabelas de Workspace, Agent, Session, Message, Workflow, Step, Skill, ToolCall ou Event** — as entidades núcleo do PRD (`.napse/context/product.md` §2) não têm persistência.

**CI** (`.github/workflows/ci.yml`): ruff, pyright, pytest unit com cobertura, teste de contrato, compose up + smoke `/health`. Inclui dois gates idiossincráticos: obrigar mudança em `.napse/context/repository-map.md` em todo PR que toca código, e um "skill choreography gate" (`tools/ci/check_skill_choreography.py`). Jobs de RLS/e2e/evals estão **comentados**.

**Testes**: ~35 arquivos unit (memória, contratos, CLI, grafo, adapters), 1 contrato, 1 integração dos 4 stores (skip-if-down). e2e e evals: só READMEs.

### Resposta à pergunta 6
O NAF hoje é um **híbrido de framework interno de agentes em estágio de contrato + monorepo de experimentos**, com fachada de plataforma. Não é plataforma operacional (nada opera), não é hub de integrações (zero conectores implementados), não é SaaS embrionário (sem auth, sem tenancy funcional, sem billing, sem deploy comprovado). A evidência decisiva: as quatro superfícies (API/MCP/CLI/web) renderizam as mesmas fixtures.

---

## 3. A tese implícita do sistema

Lendo código + docs juntos, a tese é: **"contratos primeiro, superfícies em paridade, memória como espinha dorsal, e o próprio desenvolvimento como primeiro cliente (dogfooding Codex/Claude)"**. É uma tese defensável — e o teste `tests/contract/test_public_contracts.py` + `validate_mcp_contract_alignment()` mostram que ela é levada a sério.

O problema é a tese secundária que se infiltrou sem ser declarada: **"simular o produto inteiro em mocks para alinhar shape antes de existir backend"**. Isso é razoável para um sprint de frontend; vira passivo quando os mocks ganham endpoint REST versionado (`/v1/agenda/events`), comando de CLI, descritor MCP e página web — quatro superfícies de manutenção para zero funcionalidade. Hoje o repositório gasta mais código mantendo a *aparência* do produto do que o produto.

---

## 4. Fundamento vs. improviso

**Fundamento (real, verificável):**
- Contratos Pydantic imutáveis e teste de paridade REST↔MCP (`contracts/models.py`, `naf_mcp/tools.py::validate_mcp_contract_alignment`).
- NAF Memory: Postgres source of truth, RLS com `FORCE ROW LEVEL SECURITY` + role restrito (`0003_memory_rls.py`, `PostgresMemoryStore._connect`), busca híbrida com degradação graciosa (`memory/search.py`), modelo de trust/status/lifecycle no `MemoryItem` (TrustLevel, MemoryStatus, quarentena) — isso é desenho de gente que pensou em governança de contexto.
- Padrões LangGraph determinísticos com funções injetáveis (`runtime/patterns.py`) — topologia provada antes de LLM; decisão registrada em `LEARNINGS.md` ("primeiro prova topologia, depois LLM"). Boa decisão.
- Adapters com transporte injetável e fallback in-memory (`naf_connectors/*`) — testável, baixo acoplamento.
- CI que realmente bloqueia (lint, types, unit, contrato, compose).

**Improviso vestido de fundamento:**
- `control_plane/catalog.py`: dados de negócio inventados servidos por endpoints `/v1/*` canônicos. Um consumidor externo não tem como saber que `list_agents` retorna ficção.
- Evals: `EvalManifest(status=PASSING, cases_path="tests/evals/agents/atendimento")` — o diretório não existe (em `tests/evals` há apenas README). `run_evals` no grafo verifica presença de chaves no estado e inclui `"stale_decision_warning": True` literal. `naf eval run` imprime sucesso. **O gate mais enfatizado do master prompt ("Eval obrigatório por agente") não tem implementação que meça qualquer comportamento.**
- `apps/mcp` como "servidor MCP": é uma lista de dataclasses.
- Observabilidade: compose sobe ClickHouse + MinIO + 2 serviços Langfuse; o código emite **zero** traces (único provider é Noop). Infra de observabilidade sem observação.
- `claude_worker` escreve "YAML" por concatenação de `f"{key}: {value}"` (`runtime/coding_agent/graph.py:285`) — para dicts e listas isso não produz YAML válido. Detalhe pequeno, sintomático: o artefato de handoff, peça central do processo multiagente, nunca foi consumido por máquina.

**Docs vs. código:** a documentação está **muito** à frente do código — master prompt, `architecture.md` e `product.md` descrevem um sistema 10x maior do que o existente. Pontos onde docs contradizem código: master prompt §3 chama `apps/mcp` de "servidor MCP" (não é); `product.md` §2 lista CRUD de Agents/Sessions/Messages como requisito do MVP (nenhuma rota de escrita existe); `.napse/progress.md` declara "F2 NAF Memory production wiring" e "F3 entregue e validado ao vivo" — para memória isso é majoritariamente verdadeiro, mas o mesmo arquivo lista F4 (skills + workflow runner) como próxima missão, confirmando que as "6 SDK skills" de `architecture.md` §7 **não existem como código** em lugar nenhum.

---

## 5. Onde existem sinais de kernel real

Candidatos legítimos a kernel do futuro CortexOS, por mérito do código atual:

1. **`naf_sdk.contracts`** — o vocabulário. Estável, frozen, sem dependência de infra.
2. **NAF Memory completo** (`memory/store.py`, `search.py`, `context_pack.py`, `embeddings.py`, `policies.py`, `chunker.py` + adapters de `naf_connectors`) — é o único subsistema com interface, implementação, fallback, migration, RLS e testes. O modelo trust-level/status/scope (system vs tenant) é exatamente o tipo de coisa que um vertical de saúde precisará.
3. **`runtime/patterns.py`** — biblioteca de topologias reutilizável e neutra.
4. **`TraceProvider`** (contrato, não a implementação) — superfície certa, falta o adapter.
5. **A disciplina operation-ID REST↔MCP** — como convenção de derivação de superfícies, é kernel-grade.

## 6. Onde existe confusão de fronteira

1. **Build-time vs runtime dentro de `packages/core`.** O coding agent Codex/Claude (`runtime/coding_agent/`, `coding_agent/routing.py`) é ferramenta de *processo de desenvolvimento da Napse* — escopos `CODEX_ALLOWED`/`CLAUDE_ALLOWED` com paths do seu monorepo hardcoded, owners "codex"/"claude" no enum `AgentScope` do **contrato público** `MemoryItem`. O master prompt diz que isso pertence ao `napse-core`; o código colocou no kernel. Seu vocabulário público de memória hoje carrega os nomes dos seus dois assistentes de código.
2. **Fixtures de produto dentro do kernel.** `control_plane/catalog.py` vive em `packages/core` e é importado por API, MCP e CLI. Mock de demo no mesmo pacote que contratos canônicos.
3. **Frontend com landing page de marketing** (`apps/web/src/app/page.tsx`: "hero, soluções, métricas, CTA") dentro do repo do SDK que o master prompt define como "infra interna". Marketing, produto e kernel no mesmo lugar.
4. **`.napse/` como contrato de API.** `routes/memory.py` serve `.napse/context/context-packs/*.json` via REST. O cache operacional de sessão dos seus agentes de código virou read model de plataforma. Funciona para dogfooding; contamina o conceito de "plataforma" com o layout de disco do seu processo interno.
5. **Chavess**: docs (`architecture.md` §14, README do napse-core) descrevem uma engine upstream inteira atrás de adapter. **Não comprovado no repositório** — nenhum código referencia esse adapter. Fronteira desenhada para um componente que não existe aqui.

---

## 7. Hotspots de over-engineering

1. **Quatro datastores desde o dia zero.** Neo4j hoje armazena arestas `episode→summarizes→mission` e `episode→touches→module` (`write_episode_memory`), consultadas com travessia de 1 salto que o Postgres faria com uma tabela de 3 colunas. Qdrant indexa vetores cujo default é **hashing bag-of-tokens** (`DeterministicEmbeddingProvider`) — ou seja, a "busca semântica" default não é semântica; é keyword match com extra steps. A decisão NAPSE-7 ("não fazer pgvector-only") travou custo operacional de 4 sistemas antes de existir um único usuário do retrieval além do seu próprio processo de dev. O fallback gracioso é bom código resolvendo um problema autoimposto.
2. **Stack Langfuse completa no compose, zero traces.** ClickHouse + MinIO + 2 serviços para observar um sistema que só tem `NoopTraceProvider`. Custo de boot, memória e manutenção sem retorno atual.
3. **Quádrupla superfície sobre fixtures.** Cada conceito mock (agenda, chat, eventos, agentes) existe em 4 lugares: endpoint REST, descritor MCP, comando CLI, página Next + mock TS duplicado (`apps/web/src/lib/mocks/*` re-declara o que `catalog.py` já declara, em outra linguagem). Mudar um campo custa 4-5 edições. Isso é a definição operacional de complexidade acidental.
4. **Burocracia de processo acima do peso do time.** Master prompt com locks, worktrees, handoffs YAML bidirecionais, gate de CI que **força commit em `repository-map.md` a cada PR**, "skill choreography gate", checkpoint obrigatório com bloco `next_agent` — para uma operação de 1 humano + 2 agentes. Parte disso previne acidentes reais (worktrees separados é lição aprendida legítima), mas o conjunto gera atrito fixo em todo ciclo e já produz seu próprio overhead de manutenção (`.napse/progress.md` documenta sessões gastas limpando o próprio cache).
5. **Coordenador de coding agent elaborado que não faz nada.** 394 linhas de grafo (ingress, lock, graphify, retrieval, context pack, routing, evals, episódio) para no final retornar `plan = ["Validate scope...", "Implement...", "Run ruff..."]` — uma lista fixa. O roteamento é `keyword in string` com `confidence=0.8` constante (`routing.py`). Confiança hardcoded é número de decoração.
6. **Abstrações para fornecedores ausentes**: `ModelSettings(provider="openrouter")` sem cliente OpenRouter; superfícies "plataforma/interna" de um MCP que não serve; adapter Chavess documentado sem código; `packages/shared` vazio.
7. **Onde mais simples resolveria melhor**: (a) um único read model JSON para o frontend em vez de 4 superfícies; (b) Postgres + pgvector + uma tabela de arestas em vez de 4 stores; (c) um `EVALS.md` honesto dizendo "ainda não há evals" em vez de manifests PASSING fictícios; (d) compose com Langfuse comentado até existir o primeiro trace.

---

## 8. Fluxos: existentes, parciais, documentados, ausentes

**Implementados (funcionam hoje):**
- Indexação e busca de memória local/remota com fallback (`naf memory index/search`, `/v1/memory/search`).
- Graphify do repo → módulos impactados (`graphify/repository.py`).
- Execução do coordenador determinístico com escrita de artefatos `.napse` (`naf mission run`).
- Retrieval híbrido 4-stores quando serviços estão de pé (teste `tests/integration/test_memory_stores.py`, skip-if-down).
- CI de qualidade de código.

**Parcialmente implementados:**
- Memória nos 4 stores: adapters reais, mas embeddings default não-semânticos e Neo4j subutilizado.
- Context pack governado: construção existe; nenhum consumidor real além do worker stub.
- Control plane: shapes prontos, dados fake, frontend não conectado à API.

**Documentados e não implementados** (fonte: master prompt §5-7, `product.md`, `architecture.md`):
- As 6 SDK skills como unidades; Workflow/Step runner + `/v1/workflows/{id}/run`; servidor MCP real (inbound) e ToolingSkill (outbound); auth própria + Workspace/RBAC (F1); CRUD de Agents/Sessions/Messages; Langfuse wiring; Harness/napse-core (state-sync, checkpoint, skills build-time); agente knowledge-management (F8); evals executáveis; gates de CI rls/e2e/evals (comentados no `ci.yml`).

**Implícitos que o sistema vai exigir e ninguém escreveu:**
- Roteamento de modelo por custo/valor — **central na sua tese de negócio ("modelos baratos para automação, caros para alto valor cognitivo") e inexistente**: não há criterio, nem tabela de custo, nem fallback chain. `ModelSettings` tem um campo `model: str` e nada mais.
- Webhooks/entrada de eventos externos (nenhum endpoint POST existe).
- Aprovações humanas (human-in-the-loop): nenhum contrato, estado ou fila.
- Migração de dados/versionamento de memória entre tenants.

**Fluxos-alvo da sua visão, status no repositório:** atendimento por chat — fixture; triagem — inexistente; agenda — fixture + contrato `AgendaEvent` (scheduler explicitamente adiado, ok); documentos/Drive — inexistente; financeiro recorrente (Asaas/Stripe) — inexistente; relatórios — fixture (`wf_financeiro` mock); benchmark/Firecrawl — inexistente; observabilidade — Noop; governança de dados — parcial (trust levels + RLS de memória); multi-tenant — RLS em **uma tabela**; gestão de conhecimento — bloqueada por NOF vazio no Notion (admitido em `agents/knowledge-management/README.md`).

---

## 9. Matriz de fronteiras

| Categoria | Itens | Evidência/observação |
|---|---|---|
| **Kernel obrigatório (CortexOS futuro)** | contratos (`naf_sdk.contracts` sem AgentScope codex/claude), NAF Memory (store+search+context_pack+trust model), patterns LangGraph, TraceProvider, convenção operation-ID REST↔MCP, RLS pattern | Únicos componentes com qualidade e neutralidade de kernel |
| **Útil mas não essencial** | graphify (dev-tool), CLI, fallbacks in-memory, chunker | Mantêm, mas não definem o produto |
| **Experimentos** | coding_agent coordinator, classify_scope por keywords, deterministic embeddings, fixtures do catálogo | Não devem contaminar o kernel; hoje moram dentro dele |
| **Integrações de canal** | WhatsApp/Evolution, Slack (catálogo `planned_adapter`) | Corretamente adiadas; manter fora do kernel como adapters |
| **Integrações financeiras** | Asaas/Stripe | Inexistentes; pertencem a vertical/plugin, nunca ao kernel |
| **Integrações de contexto** | Notion, Linear, Google Drive/Calendar, Firecrawl | Notion/Linear são usados como sistema de registro do processo (correto); nenhum adapter de código existe |
| **Específico de saúde** | nada existe | Correto para a fase; PHI exigirá camada própria (ver §10) |
| **Específico do seu uso interno** | `.napse/` inteiro, master prompt, scope.yaml codex/claude, handoffs, repository-map gate, landing page Napse | Não pode vazar para o kernel — hoje vaza (AgentScope no contrato, `.napse` como read model REST) |

**Sistema de registro (deve continuar fora do NAF):** Notion (produto/decisões), Linear (execução), Git (código), Google Calendar/Drive (agenda/arquivos) — o repositório já assume isso corretamente (`progress.md`: "Notion e Linear são MCPs/tools externos conectados, não dependências internas do kernel"). Não tente substituí-los; a issue NAPSE-9 parada "aguardando decisão do dono" mostra que nem o processo atual sincroniza sozinho.

**Plano de controle:** API + CLI + web — corretos como leitores dos mesmos contratos; hoje leem ficção.

---

## 10. O que precisa existir antes de MedCortex

Em ordem de dependência, com base no que falta no código:

1. **Identidade e tenancy reais**: auth própria (F1 inteira), Workspace persistido, RBAC, RLS em *todas* as tabelas — hoje só `naf_memory_items`.
2. **Modelo de entidades persistido**: Agent/Session/Message/Workflow/Event em migrations. Sem isso não há histórico clínico de interação possível.
3. **Execução real de agente**: cliente LLM (OpenRouter), um agente E2E com tool dispatch, retries e estado — o `e2e_agent` gate do master prompt §10, hoje sem nenhuma suíte.
4. **Roteamento de modelo com política de custo** — sua tese econômica depende disso e não há uma linha de código.
5. **Evals que medem comportamento**, não presença de chaves. Para saúde, evals de segurança clínica são pré-condição regulatória prática.
6. **Observabilidade viva**: Langfuse emitindo, auditoria persistida (Event em Postgres, não fixture).
7. **Camada de compliance**: criptografia, retenção, consentimento, trilha de auditoria imutável, LGPD (e CFM/SBIS se houver decisão clínica assistida). Risco regulatório real: hoje o compose roda **Neo4j com `NEO4J_AUTH: none`** e senhas default — aceitável em dev, mas o repositório não tem nenhuma distinção dev/prod de secrets (`infra/compose/docker-compose.yml:96`).
8. **Deploy e operação comprovados**: existe `infra/deploy/hostinger.env.example`, mas nenhum pipeline de deploy no CI.

MedCortex antes disso seria vender um prontuário pintado num outdoor.

---

## 11. Três opções de arquitetura futura

### Opção conservadora — "um agente real sobre Postgres"
- **Kernel**: contratos + memória **reduzida a Postgres (+pgvector) e Redis**; Qdrant/Neo4j desligados do compose (código de adapter fica, dormente).
- **Externo**: Notion/Linear/Calendar/Drive seguem sistema de registro; sem novos conectores.
- **Plugin**: nada novo; MCP real adiado.
- **Vertical**: nenhuma.
- **Complexidade operacional**: cai ~60% (2 serviços vs 6+Langfuse).
- **Custo**: mínimo; embeddings via API barata só quando precisar.
- **Risco**: baixíssimo de quebrar; risco real é estagnar na camada de infra e nunca entregar valor visível — mitigado se a meta única for "1 agente LLM E2E com eval real em 4-6 semanas".
- **Proteção contra arrependimento**: alta. Tudo que você adia aqui é reversível; nada que você constrói vira passivo.

### Opção equilibrada — "kernel honesto + um fluxo de dogfooding real" (recomendada, ver §13)
- **Kernel**: contratos limpos (remover AgentScope codex/claude do contrato público), memória 4-stores **mantida mas com Neo4j atrás de feature flag**, runtime patterns + primeiro provider LLM (OpenRouter) com tabela de roteamento custo/valor, TraceProvider→Langfuse real, auth F1.
- **Externo**: Notion/Linear como registro; Calendar/Drive/pagamentos adiados explicitamente.
- **Plugin/integration**: servidor MCP **real** (FastMCP sobre os operation IDs existentes — o trabalho de derivação já está pronto em `naf_mcp/tools.py`); 1 conector real (provavelmente Notion, que seu processo já usa).
- **Vertical**: nenhuma até o gate do master prompt §6 ("CI/CD completo, deploy, evals") ser verdade.
- **O que muda**: fixtures saem de `packages/core` para um módulo `demo/` ou morrem; frontend conecta em `/v1/memory/*` e `/v1/status` reais.
- **Complexidade**: igual à atual em serviços, menor em superfícies (matar duplicação de mocks).
- **Custo**: LLM barato para o agente interno; Langfuse self-host já está no compose.
- **Risco**: médio; exige disciplina para não abrir nova frente antes do agente E2E passar eval real.
- **Proteção**: alta — cada peça construída é exigida por qualquer futuro (auth, LLM, MCP, observabilidade são invariantes da visão).

### Opção agressiva — "low-code builder + plataforma multi-superfície agora"
- **Kernel**: tudo da equilibrada + workflow runner dinâmico + builder visual (xyflow já está no `package.json` do web) + multi-tenant completo + conectores de canal.
- **Externo→interno**: começa a absorver agenda/documentos/financeiro como features.
- **Vertical**: MedCortex como repo paralelo iniciado em ~2 trimestres.
- **Complexidade/custo**: explode — 4 stores + Langfuse + N conectores + frontend produto + vertical, mantidos por 1 pessoa + agentes.
- **Risco**: alto e do tipo que você mesmo nomeou: castelo bonito, caro e frágil. A evidência de que essa trajetória já produz fachada antes de função está no repositório (catálogo fake, evals fake, MCP fake).
- **Proteção**: baixa. Cada superfície construída sobre fundação ausente vira retrabalho quando a fundação chegar.

---

## 12. Diagnóstico de maturidade

| Dimensão | Nota | Justificativa (evidência) |
|---|---|---|
| Clareza de domínio | **bom** | Vocabulário consistente (contracts, ADR-0008 separa kernel/CortexOS); perde pontos pelo AgentScope codex/claude em contrato público |
| Clareza arquitetural | **médio** | Camadas bem desenhadas no papel; no código, fixtures e dev-process dentro do kernel borram tudo |
| Reusabilidade | **médio** | Memória e patterns são reutilizáveis; o resto é específico ou vazio |
| Observabilidade | **muito fraco** | `NoopTraceProvider` é a única implementação; logging só `logger.warning` em fallbacks; nenhuma métrica |
| Readiness para produto | **muito fraco** | Sem auth, sem escrita, sem agente, sem deploy; superfícies servem ficção |
| Readiness multi-tenant | **fraco** | RLS real mas em 1 tabela; `tenant_id="napse"` hardcoded nos seeds; sem onboarding/isolamento de credenciais |
| Readiness healthtech | **muito fraco** | Nada de PHI, criptografia, retenção; Neo4j sem auth no compose |
| Qualidade de boundaries | **médio** | Protocols + DI + fallbacks: bom; vazamentos descritos no §6 |
| Risco de manutenção | **médio-alto** | Quádrupla superfície de mocks + burocracia `.napse` geram atrito fixo; código pequeno ainda contém o risco |
| Risco de lock-in acidental | **fraco (bom)** | stdlib HTTP para Qdrant/embeddings, providers trocáveis; única dependência estrutural é LangGraph — aceitável e declarada |
| Custo de evolução | **médio** | Base de código pequena e tipada evolui rápido; o processo em volta e a duplicação de superfícies são o imposto |

---

## 13. Plano de correção por fases

**Imediato (esta semana):**
1. **Matar a mentira dos evals**: trocar status `PASSING` das fixtures por `MISSING`, ou apagar os manifests fake de `catalog.py`; fazer `naf eval run` retornar erro "não implementado". Um sistema cuja cultura é "eval obrigatório" não pode ter evals decorativos — isso corrói a única vantagem real do seu processo.
2. **Rotular fixtures como fixtures**: mover `control_plane/catalog.py` para `naf_sdk/demo/` (ou prefixar endpoints com `/v1/demo/`), para que nenhuma superfície canônica sirva ficção sem dizer.
3. Tirar `AgentScope.CODEX/CLAUDE` do contrato público `MemoryItem` (virar `metadata` ou enum interno do napse-core).

**Curto prazo (2-6 semanas):**
4. **Primeiro agente real**: cliente OpenRouter + um dos 6 patterns com LLM injetado + Langfuse emitindo trace + um eval que mede resposta (mesmo que 10 casos). Isso destrava o resto: vira o `e2e_agent` gate, valida memória com uso real e dá conteúdo verdadeiro ao control plane.
5. **Tabela de roteamento de modelos** (yaml simples: tarefa → modelo barato default → escalação) — é sua tese econômica; comece rudimentar.
6. MCP server real com FastMCP sobre os descritores existentes (trabalho pequeno, os operation IDs já estão alinhados).
7. F1 (auth + workspace) antes de qualquer nova superfície.

**Adiar de propósito (e escrever que adiou):**
- Conectores de canal (já adiado, manter), scheduler (idem), pagamentos, Firecrawl, Calendar/Drive, builder low-code, qualquer código de vertical. Frontend novo: congelar até existir API real para consumir.

**Matar:**
- Stack Langfuse do compose **até** o item 4 existir (ou comentar os 4 serviços).
- Neo4j do caminho default (`NAF_NEO4J_URL` vazio por padrão) até existir um caso de uso de grafo que Postgres não resolva.
- O gate de CI `repository-map` (atrito fixo, valor duvidoso — o mapa pode ser gerado pelo graphify que você já tem).
- Mocks TS duplicados em `apps/web/src/lib/mocks` à medida que páginas conectarem na API.

**Proteger:**
- `naf_sdk.memory` inteiro, `contracts`, `patterns.py`, teste de contrato REST↔MCP, a disciplina de ADRs e o `LEARNINGS.md` (que é, ironicamente, um dos artefatos mais valiosos do repo).

**Extrair como kernel (quando CortexOS nascer):**
- Os 5 itens do §5, e nada mais. Critério de corte: "um vertical de saúde precisaria disso sem modificação?".

**Ainda não merece existir:**
- AgendaEvent/ChatThread/ChatTurn como contratos públicos (nasceram para alimentar telas mock); GovernanceCortex; superfície "plataforma" do MCP (sem consumidor externo, tudo é "interna").

---

## 14. Decisão recomendada e por quê

**Opção equilibrada, com a sequência: honestidade → agente real → auth → MCP real.**

Por quê: a conservadora desperdiça o que já está pago (adapters dos 4 stores funcionam e têm testes; desmontar custa quase tanto quanto manter dormente). A agressiva repete o erro já visível no repositório — construir superfície antes de função. A equilibrada usa a sua melhor qualidade comprovada (disciplina de contratos e de memória) e ataca a sua pior lacuna comprovada (nenhum comportamento real, nenhuma medição real).

O teste de progresso para os próximos 60 dias não é "quantas fases F* avançaram", é uma frase: **"existe um agente que chama um modelo, usa a memória, aparece no Langfuse e passa num eval que poderia reprovar"**. Tudo no repositório hoje conspira para parecer que isso já existe. Não existe. Quando existir, o resto da visão — CortexOS, MedCortex, low-code — passa a ser extração de algo vivo em vez de promessa sobre fixtures.

---

### Onde você está errando na forma de pensar (perguntas 11-12, direto)

1. **Você está tratando especificação como progresso.** O master prompt, os gates e as fases dão sensação de avanço; o diff de funcionalidade real entre F0 e hoje é: memória. Só.
2. **Paridade de superfícies virou fim em si.** API=MCP=CLI=web em paridade de *mocks* é paridade de nada, com custo 4x.
3. **O processo multiagente está consumindo o orçamento de engenharia do produto.** Locks, handoffs, checkpoints e reconciliações Linear/Notion aparecem em todos os artefatos de sessão; nenhuma sessão registrada entregou um LLM call.
4. **"Public-ready contracts" antes de um usuário é otimização prematura de API.** Contratos estabilizam com uso; congelar shapes contra mocks garante retrabalho quando o primeiro uso real chegar.
5. **O risco de castelo não está nos 4 stores em si — está em cada camada nova construída sobre uma camada que ainda é cenografia.** O frontend consome mocks que imitam endpoints que servem fixtures que simulam agentes que não existem. Quatro andares, fundação zero.
