# Taxonomia de Entidades

| Campo | Valor |
|---|---|
| **Propósito** | Lista oficial do "o que existe" no sistema Napse; pré-condição para schema, eventos e permissões |
| **Escopo** | Entidades técnicas + de negócio; não define campos (isso é contrato/código) |
| **Dono** | Eng (técnicas) · Fundador (negócio) |
| **Status** | ativo |

## Entidades (núcleo técnico — FATO: 11 já em `naf_sdk.contracts`)
Workspace · User · ApiKey · Agent · Session · Message · Workflow · Step · ToolCall · MemoryItem · Event · EvalManifest · Connector.

## Entidades de processo (Napse Core)
Mission · Task · Policy · Decision(ADR) · Checkpoint · Lock.

## Entidades de negócio (novas)
Asset · Offer · Product · Client(Workspace de cliente) · Lead · Engagement(projeto Studio) · Report · Risk · Benchmark · SkillRecord (registro do pipeline de promoção).

## Regra de negócio
QUANDO um conceito precisar ser persistido/medido/permissionado SE não for entidade desta lista ENTÃO propor aqui primeiro (com dono e eventos) EXCETO metadata efêmera REGISTRANDO decisão. Entidade sem eventos associados é suspeita de over-engineering.

## Eventos de entrada
ADR novo · migration nova · oferta nova.

## Requisitos de memória
Esta página é memória **semântica** com `claim_type=política`. Cada entidade aponta seu armazenamento (taxonomia → NAF-MEMORY-SYSTEM §3).

## Limites / Aprovação / Métricas / Riscos
Limite: não modelar entidade de vertical aqui (vai no vertical pack). Aprovação: nova entidade técnica = ADR (A1). Métrica: entidades sem evento/uso após 90d (alvo 0 — matar). Risco: inflação de entidades → revisão trimestral.

## Dependências / Open questions
Depende: Glossário, Taxonomia de Eventos. OQ: Lead é entidade própria ou estado de Contact? (decidir no 1º cliente do funil A3).
