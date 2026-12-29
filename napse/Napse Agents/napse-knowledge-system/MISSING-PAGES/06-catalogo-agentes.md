# Catálogo de Agentes (consolida e substitui "Veja um exemplo" como registro oficial)

| Campo | Valor |
|---|---|
| **Propósito** | Registro único de todo agente (existente, em construção, planejado) com contrato completo |
| **Escopo** | Agentes runtime e build-time; não cobre Core Skills (metodologia) |
| **Dono** | Eng (contrato) · Fundador (ativação) |
| **Status** | ativo |

## Contrato obrigatório por agente
objetivo mensurável · task_class+teto · workflow (1 dos 6 padrões) · tools · memória (lê/escreve/planos) · policies · **autonomia A0–A3** · eval que reprova · dono humano · status (planejado/sandbox/ativo/aposentado).

## Catálogo atual
| Agente | Tipo | Status | Eval |
|---|---|---|---|
| Coordinator (build-time) | build | ativo (determinístico) | smoke (real em M5) |
| knowledge-qa | curador/leitura | **em construção (M4)** | groundedness/recusa/quarentena |
| triage | operacional | planejado | acurácia de rota ≥95% |
| report-builder | analítico | planejado | números 100% conferíveis |
| benchmark-monitor | analítico | planejado (pós-gate Firecrawl) | precisão de diff |
| scheduling-assistant | operacional HITL | planejado | 0 escrita sem aprovação |
| knowledge-management | curador/escrita | planejado (etapa 2) | 100% divergências plantadas |
| clinical-intake (MedCortex) | vertical | futuro — fora do kernel | revisão profissional |

## Regra de negócio
QUANDO alguém quiser criar agente SE não houver entrada aqui com contrato completo ENTÃO não nasce EXCETO experimento sandbox com prazo REGISTRANDO `agent.*`. Se o eval não pode reprovar, o agente não existe.

## Eventos de entrada
`eval.passed/failed` · `agent.run_completed` · pipeline de promoção (skill→agente).

## Aprovação humana
Ativação: A1 com eval PASS · mudança de prompt/modelo/tools: reexecutar eval (invalida baseline).

## Métricas
scorecard 7-checks por agente · custo por resultado · taxa de escalação boa.

## Riscos
Proliferação de agentes sem dono → revisão mensal; agente "faz-tudo" → proibido por contrato.

## Dependências / OQ
Depende: Scorecards (07), Autonomia (08), eval runner (M5). OQ: versionamento de agente (v1/v2 convivem?) — decidir no 2º agente ativo.
