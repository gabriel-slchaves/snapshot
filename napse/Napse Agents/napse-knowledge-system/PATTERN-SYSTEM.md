# PATTERN-SYSTEM.md — Padrões reconhecidos e taxonomias canônicas

> Consolidação dos padrões implícitos do workspace+repo em taxonomias oficiais. Cada taxonomia indica FONTE (onde já existe de forma embrionária). Estas taxonomias alimentam as MISSING-PAGES 03/04/05.

## 1. As 16 taxonomias canônicas

### 1.1 Entidades (o que existe)
`Workspace · User · ApiKey · Agent · Session · Message · Workflow · Step · ToolCall · MemoryItem · Event · EvalManifest · Skill(CoreSkill|KernelService) · Asset(ativo de negócio) · Offer · Product · Connector · Mission · Task · Policy · Risk · Decision(ADR)`
FONTE: `naf_sdk.contracts` cobre 11; negócio (Asset/Offer/Product/Risk) só no offers-lab. Regra: **toda entidade nova nasce no glossário antes de nascer no código.**

### 1.2 Eventos (o que acontece) — taxonomia por prefixo
`lead.* (received, qualified, lost)` · `conversation.* (started, escalated_to_human, resolved)` · `schedule.* (booked, confirmed, no_show, rescheduled)` · `payment.* (charged, received, overdue)` · `agent.* (run_started, run_completed, escalated, blocked)` · `memory.* (written, promoted, quarantined, invalidated)` · `eval.* (passed, failed, baseline_updated)` · `mission.* / task.* (started, done, blocked)` · `policy.* (violated, approved_exception)` · `cost.* (run_recorded, budget_exceeded)`
FONTE: `EventType` no contrato (8 tipos técnicos); a camada de negócio não existe. Regra: **evento é fato imutável com ator, tenant, correlação e custo.**

### 1.3 Memórias (4 tipos — núcleo do NAF, detalhe em NAF-MEMORY-SYSTEM.md)
**Semântica** (o que sabemos: docs, decisões, fatos com trust level) · **Episódica** (o que aconteceu: episódios de missão/atendimento) · **Procedimental** (como se faz: playbooks, templates, skills, prompts versionados) · **Analítica** (o que os números dizem: eventos agregados, custos, scorecards).
FONTE: o código já tem semântica (MemoryItem) e episódica (episodes); procedimental está espalhada (playbooks no Notion, skills `.agents/`, missões); analítica não existe (nasce com `naf_events`, M3).

### 1.4 Agentes — contrato canônico
`objetivo mensurável · task_class(custo) · workflow(1 dos 6 padrões) · tools · memória(lê/escreve/planos) · policies(proibições) · nível de autonomia(A0–A3) · eval que reprova · dono humano`. FONTE: página "Veja um exemplo" (06-09). Tipologia: Operacionais (recepção/follow-up) · Analíticos (report/benchmark) · Curadores (knowledge) · Build-time (Coordinator/papéis NOF).

### 1.5 Skills — dois planos, um pipeline
Core Skills (build-time, metodologia) · Kernel Services (runtime). **Pipeline de promoção** (padrão nº1 da casa, agora oficial):
`repetição observada (3×) → checklist/playbook (procedimental) → template parametrizado → skill executável → ativo de oferta → módulo de produto`. Cada promoção exige: evidência de repetição, dono, eval e versão.

### 1.6 Ativos (matriz de negócio)
Studio(caixa) · Agents(conversão) · Care(recorrência) · Academy(autoridade) · Labs(P&D/prova) · NAF(margem, interno) · CortexOS(kernel, interno) · MedCortex(produto). FONTE: offers-lab/STRATEGY §3. Regra: todo ativo declara **o que gera** (caixa/recorrência/autoridade/margem) — ativo sem papel é hobby.

### 1.7 Ofertas → 1.8 Produtos
Oferta = dor+promessa+mecanismo+preço+prova+recorrência (10 catalogadas em OFFERS.md). Produto = oferta que repetiu ≥5× com <20% de customização e ganhou contrato de software. Fronteira explícita: **serviço vende cobertura; produto vende sistema.**

### 1.9 Fluxos
Tipos: captura (lead/webhook) · conversa (atendimento/triagem adm) · agenda · financeiro · relatório · curadoria (memória) · build (dev ops). Todo fluxo declara: evento de entrada → padrão LangGraph → eventos de saída → exceção humana.

### 1.10 Benchmarks
Interno (baseline de eval por agente) · de mercado (Greenbook p/ MedCortex; Verboo p/ conversacional) · público (Labs, com metodologia aberta). Regra: benchmark sem metodologia citável não é publicado.

### 1.11 Dashboards
Painel do Dono (cliente) · Painel da Operação (Napse: funil, MRR, churn, custo IA) · Painel do Kernel (traces, evals, custo por agente). Regra: dashboard só nasce do evento que já existe — dado antes do módulo.

### 1.12 Regras de negócio (formato canônico)
`QUANDO <evento> SE <condição/política> ENTÃO <ação> EXCETO <exceção→humano> REGISTRANDO <evento de auditoria>`. Toda regra mora numa página com dono e métricas (template único).

### 1.13 Políticas
Escopo (quem altera o quê) · Trust/proveniência · Frescor/retenção · Retrieval · Custo (model-routing) · Autonomia (A0–A3) · Saúde/fronteira clínica · LGPD/dados. FONTE: `.napse/policies/*` (4 já existem em YAML).

### 1.14 Scorecards (7 checks — adaptado de AgentixLabs + NIST)
task success · tool correctness · grounding/evidência · policy compliance · qualidade de escalação · custo-por-resultado · resistência a drift/regressão. Vide MISSING-PAGES/07.

### 1.15 Riscos
Categorias: posicionamento · over-engineering · regulatório(saúde/LGPD) · dependência de founder · custo LLM · segurança(injection) · reputação(métrica falsa). Formato NIST-adaptado: mapear→medir→gerir→governar. Vide MISSING-PAGES/09.

### 1.16 Decisões arquiteturais
ADR no repo (`docs/adr/`) para técnica; comentário no Linear para execução; Notion para produto. **Decisão sem registro = decisão que não houve.**

## 2. Os 5 padrões mais importantes (meta-padrões)

1. **Pipeline de promoção** (1.5): repetição→skill→ativo→produto. É a tese da empresa em forma de mecanismo.
2. **Memória governada** (1.3 + trust/quarentena): conhecimento só entra em produção com proveniência, escopo e validade — é o que separa o NAF de um wrapper de RAG.
3. **Eval como porta** (1.14): nada ativa sem reprovação possível — em código, em oferta, em página.
4. **Honestidade de estado**: fato ≠ simulação ≠ meta, em docs, landings e dashboards.
5. **Separação kernel × processo × vertical** com a regra de extração "repete em ≥2 contextos" (1.6/1.16).

## 3. Sistema documental (como o Notion passa a operar)

- **Second Brain** vira o hub do sistema: glossário + taxonomias + catálogos (agentes, skills, ativos) + páginas de regra.
- Toda página nova usa o **template único** (ver MISSING-PAGES/_TEMPLATE.md).
- Hierarquia de verdade mantida (NOF): Notion(produto) > Linear(execução) > ADR > código > `.napse`.
- Páginas históricas ganham prefixo de data e saem da navegação principal; legado ClinicCortex arquivado.
