# Modelo de Memória do NAF (página Notion — fonte completa: NAF-MEMORY-SYSTEM.md)

| Campo | Valor |
|---|---|
| **Propósito** | Definir os 4 tipos de memória, seus gates e o loop de consolidação — o núcleo do NAF |
| **Escopo** | Tipos, stores, gates, consolidação. Não cobre retrieval técnico (código) |
| **Dono** | Eng + Fundador |
| **Status** | ativo |

## Definição
O NAF é o **sistema de memória operacional e governança de execução** da Napse: captura operação como eventos, consolida em memória governada e controla leitura, escrita, custo e ação dos agentes.

## Tipos
| Tipo | Pergunta que responde | Onde |
|---|---|---|
| Semântica | o que sabemos? (com trust + claim_type) | Postgres+pgvector |
| Episódica | o que aconteceu? | Postgres (episodes) |
| Procedimental | como se faz? (playbooks, prompts, skills) | **Git** + registro |
| Analítica | o que os números dizem? | `naf_events` → views |

## Regra de negócio (consolidação)
QUANDO ≥3 episódios similares SE padrão identificado ENTÃO gerar candidato semântico/procedimental com `trust=generated_candidate` EXCETO domínio clínico (sempre humano) REGISTRANDO `memory.promoted` após gate (humano ou eval).

## Eventos de entrada
`agent.run_completed` (episódio) · `memory.written` · feedback humano · `eval.passed`.

## Requisitos de memória (meta)
Quarentena nunca entra em contexto; opinião nunca autopromove a fato; vencido vira stale; tudo com proveniência.

## Limites
Não é data lake: memória sem consumidor declarado é custo, não ativo.

## Aprovação humana
Promoção a `validated_decision`: A1 · escrita em Tenant Memory de saúde: A0/A1 sempre.

## Métricas
Itens promovidos/mês · taxa de groundedness no scorecard · % retrieval servido por memória validada · custo de memória por cliente.

## Riscos
Contaminação (gerado vira "fato") → eval de não-contaminação · inchaço → frescor/retenção.

## Saídas / Dependências / OQ
Saídas: context packs, relatórios, skills. Depende: NAPSE-14 (planos system/tenant), M3 (analítica). OQ: política de retenção por claim_type; quando Neo4j volta (relações reais).
