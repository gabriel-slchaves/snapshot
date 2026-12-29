# Matriz de Riscos (NIST AI RMF adaptado)

| Campo | Valor |
|---|---|
| **Propósito** | Registro vivo de riscos com função NIST (Govern/Map/Measure/Manage) traduzida para a escala Napse |
| **Escopo** | Riscos de IA, negócio e regulatório. Não cobre risco financeiro pessoal |
| **Dono** | Fundador |
| **Status** | ativo |

## Tradução NIST → Napse
**GOVERN** = NOF + esta matriz + matriz de autonomia · **MAP** = identificar risco ao criar agente/oferta (campo "riscos" do template) · **MEASURE** = scorecards + eventos `policy.violated`/`cost.budget_exceeded` · **MANAGE** = mitigação com dono e prazo, revisada mensalmente.

## Registro (top-10 atual)
| # | Risco | Prob | Impacto | Mitigação | Dono |
|---|---|---|---|---|---|
| R1 | Promessa clínica indevida (copy/agente) | M | crítico | fronteira por contrato+sistema; revisão jurídica; A0 | Fundador |
| R2 | Vazamento cross-tenant (PII/PHI) | B | crítico | RLS total (M6); teste de isolamento no CI | Eng |
| R3 | Prompt injection / memória contaminada | M | alto | quarentena (existe); eval de contaminação; trust mínimo p/ decisão | Eng |
| R4 | Custo LLM descontrolado | M | médio | model-routing com teto (M2); p95 no scorecard | Eng |
| R5 | Métrica simulada publicada como real | M | alto | rótulo obrigatório; checklist de publicação | Fundador |
| R6 | Gargalo de founder (venda+entrega+suporte) | A | alto | playbooks; freela mês 3; Care com fair use | Fundador |
| R7 | NAF crescer sem cliente (over-engineering) | M | médio | backlog só com issue de operação ligada | Fundador |
| R8 | Incumbente (Greenbook) descer ao operacional-comercial | M | médio | velocidade no nicho; memória local como moat; integração>substituição | Fundador |
| R9 | Dependência de fornecedor (Meta/BSP, OpenRouter) | B | médio | adapters trocáveis; export de dados; 2º BSP mapeado | Eng |
| R10 | Drift silencioso de agente em produção | M | alto | conjunto congelado + re-run a cada mudança; amostragem semanal | Eng |

## Regra de negócio
QUANDO risco novo for identificado (campo "riscos" de qualquer página/agente) SE não estiver aqui ENTÃO adicionar com dono+mitigação EXCETO duplicata REGISTRANDO revisão mensal. Risco crítico sem mitigação ativa bloqueia release relacionado.

## Métricas
incidentes/mês por categoria (alvo: R1=0, R2=0) · riscos sem revisão >30d (alvo 0).

## Dependências / OQ
Depende: eventos, scorecards, autonomia. OQ: seguro/responsabilidade civil para operação em saúde — quando contratar.
