# Taxonomia de Eventos

| Campo | Valor |
|---|---|
| **Propósito** | Vocabulário oficial do "o que acontece"; base da memória analítica, auditoria e automações |
| **Escopo** | Eventos de negócio + técnicos; formato e regras de emissão |
| **Dono** | Eng |
| **Status** | ativo (implementação a partir de M3/`naf_events`) |

## Formato canônico
`{tipo, ator(agente|humano|sistema), tenant, subject_id, correlação, custo?, payload, timestamp}` — **imutável**.

## Famílias (prefixos)
`lead.*` received/qualified/lost · `conversation.*` started/escalated_to_human/resolved · `schedule.*` booked/confirmed/no_show/rescheduled · `payment.*` charged/received/overdue · `agent.*` run_started/run_completed/escalated/blocked · `memory.*` written/promoted/quarantined/invalidated · `eval.*` passed/failed/baseline_updated · `mission.*`/`task.*` started/done/blocked · `policy.*` violated/approved_exception · `cost.*` run_recorded/budget_exceeded.

## Regra de negócio
QUANDO qualquer módulo executar ação com efeito SE houver família correspondente ENTÃO emitir evento ANTES de considerar a ação concluída EXCETO leituras puras REGISTRANDO custo quando houver LLM. Evento novo fora das famílias → propor aqui primeiro.

## Eventos de entrada
ADRs, novas integrações, novos fluxos.

## Ferramentas / Requisitos de memória
Postgres `naf_events` (RLS) → views analíticas. Eventos alimentam: episódica (composição de runs), analítica (agregados), automações (gatilhos).

## Limites
Evento não é log de debug (trace é no Langfuse); não carrega PII desnecessária no payload.

## Aprovação humana
Nova família: A1 (review eng). Remoção: nunca — deprecia.

## Métricas
% ações com evento (alvo 100%) · eventos órfãos (sem consumidor em 90d → revisar).

## Riscos
Taxonomia inflar → família nova exige 1 consumidor declarado (dashboard/automação/relatório).

## Saídas / Dependências / OQ
Saídas: dashboards, scorecards, gatilhos. Depende: entidades, `naf_events` (M3). OQ: retenção por família (LGPD) — definir com a 09-matriz-riscos.
