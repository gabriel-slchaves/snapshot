# INVENTORY.md — Inventário completo: Notion "Napse Digital" + repo NAF

> Legenda de profundidade: 🔍 lido integralmente · 👁 lido parcialmente (hub/highlight) · ⬜ em branco. Estado em 2026-06-10. FATO = verificado na fonte; INF = inferência.

## 1. Notion — árvore completa

| Página | Estado | Conteúdo | Avaliação |
|---|---|---|---|
| **Napse Digital** (raiz) | 🔍 | Hub: Comece aqui, Corporativo, DNA Visual / Operação / SaaS | ok como índice |
| ├ Comece aqui | 👁 | template padrão Notion (INF) | descartável |
| ├ Corporativo | 👁 | institucional | não auditada a fundo |
| ├ DNA Visual | 👁 | marcas: OS, Agents, Studio, Labs, Academy | ok; duplica com DNA Visual sob ClinicCortex (⚠) |
| ├ **Arquitetura Técnica** | 🔍 | arquitetura-alvo (camadas, engines) + banner de reconciliação 06-09 | alvo, sem código por trás das camadas Cortex |
| ├ **Arquitetura da Empresa** | 🔍 | visão macro v1 (Cortex layer, ClinicCortex morto) + banner 06-09 | histórica; nomenclatura legada marcada |
| ├ Linear - Workflow Job | 👁 | processo Linear | não auditada |
| ├ **Second Brain** | 🔍 | hub quase vazio + database **Skills** (catálogo mattpocock) | subutilizada — candidata a hub do sistema documental |
| ├ **NAF SDK** (hub) | 🔍 | reescrita 06-09: o que é, tese, links canônicos, db Times | ok |
| │ ├ **NAF SDK — PRD** | 🔍 | reescrito 06-09: visão, estado real, M1–M7 | canônico |
| │ ├ **NAF SDK — Especificação Técnica** | 🔍 | reescrita 06-09: glossário, stack, camadas×estado | canônico |
| │ ├ **Napse Core** | 🔍 | reescrita 06-09: Core Skills (tabela), Coordinator, estado real | canônico |
| │ │ └ **NOF** | 🔍 | materializada 06-09: princípios, hierarquia, ciclo, papéis | canônico |
| │ ├ **Veja um exemplo** | 🔍 | reescrita 06-09: 7 agentes exemplo c/ contrato | canônico (vira Catálogo de Agentes) |
| │ ├ Relatório — Harness, NAF CLI e Frontend | 🔍 | registro de sessão 06-04 | histórico |
| │ ├ Napse — Design System | 🔍 | tokens, telas, stack front | canônico p/ frontend |
| │ ├ Control Plane: Progresso | 🔍 | state-sync Codex/Claude | histórico; arquivar pós-M7 |
| │ └ Missão Claude — NAF Memory (+ Boas práticas) | 🔍 | missão + relatório técnico F2/F3 | histórico valioso (insumo de memória procedimental) |
| ├ Napse Studio | ⬜ | **em branco** | lacuna (oferta já existe no offers-lab) |
| ├ Napse OS | ⬜ | **em branco** | matar ou definir (colide com "CortexOS"?) ⚠ |
| ├ Napse Agents | ⬜ | **em branco** | lacuna |
| ├ Napse Academy | 👁 | (INF: vazia/rasa) | lacuna |
| ├ Napse Labs | 👁 | (INF: vazia/rasa) | lacuna |
| └ **ClinicCortex** (seção SaaS) | 🔍 | hub legado → CortexOS (⬜ vazia), DNA Visual (dup), PsicCortex, EsteticCortex, MedCortex, VetCortex, FisioCortex + anexo arquitetura v1 | **legado**: nome morto (NAPSE-5); arquivar/migrar |

**Databases:** Times (sob hub NAF) · Skills (sob Second Brain).

## 2. Repo NAF (resumo do inventário técnico — auditoria completa em `napse/diagnostico-naf-sdk.md`)

| Ativo | Estado FATO |
|---|---|
| `naf_sdk.contracts` | ✅ contratos Pydantic canônicos |
| `naf_sdk.memory` | ✅ único subsistema completo: store Postgres+RLS, hybrid search, **trust levels, quarentena, status, validação de memória ativa, context packs, episódios** |
| `runtime/patterns.py` | ✅ 6 topologias LangGraph determinísticas (inclui generate_and_filter, tournament, adversarial_verification) |
| `runtime/coding_agent` (Coordinator) | ✅ grafo build-time; sem LLM |
| LLM/roteamento, auth, MCP server, evals executáveis, observabilidade | ❌ inexistentes — roadmap M1–M7 (Linear `NAF — Kernel & MVP`) |
| `.napse/` | ✅ missões, policies (scope/trust/freshness/retrieval), evals YAML (manifestos sem runner), LEARNINGS.md, progress.md |
| ADRs 0006–0008 | ✅ decisões registradas |

## 3. Ativos paralelos (fora do Notion/repo)

| Pasta | Conteúdo |
|---|---|
| `napse/diagnostico-naf-sdk.md`, `fluxos-naf-sdk.md`, `roadmap-60-dias.md`, `relatorio-alteracoes.md`, `proximos-fluxos.html` | auditoria + roadmap M1–M7 (2026-06-09) |
| `napse/napse-offers-lab/` | STRATEGY, OFFERS (10), POSITIONING, OPS-MAP, COPY-BANK, VALIDATION + 5 landings |
| **Artigo do fundador** | fornecido em texto bruto nesta sessão (não localizado no Notion — FATO: busca retornou vazio); inacabado, trava após o trecho do LangGraph/IoT |

## 4. Referências externas lidas

Verboo (pricing/copy BR) 🔍 · **Greenbook** (benchmark direto do MedCortex: clinic-OS com IA, R$300–500/mês, #1 HealthBench, secretária virtual no plano Pro) 🔍 · AgentixLabs scorecard (7 checks de eval) 🔍 · Activepieces/Flowise/Attio/NIST AI RMF (conhecimento prévio) · links de share ChatGPT/Claude: **inacessíveis** (FATO: fetch bloqueado) — não considerados.
