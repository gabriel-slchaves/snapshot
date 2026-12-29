# ⚠️ ARQUIVADO — experimento, NÃO é o CortexOS real

> Status definido em 2026-06-11 (MED-011 / NAPSE-49).

Esta pasta é um **experimento arquivado** de stack Docker com LangGraph OSS + OpenClaw + OpenRouter.
Permanece apenas como **referência técnica**. Não desenvolver aqui.

## Glossário vigente (evitar a colisão de nomes)

- **CortexOS real** — kernel compartilhado das verticais da Napse. Começa agora como o pacote
  `cortexos-contracts` dentro do monorepo `medcortex` e evolui para kernel compartilhado
  (extração maior só após o gate do NAF: CI/CD + deploy + evals).
- **`cortexos-api`** — nome antigo do backend do ClinicCortex. No fork MedCortex foi renomeado
  para `medcortex-api`. Não confundir com o CortexOS real.
- **`napse/cortexOS` (esta pasta)** — experimento arquivado. Referência apenas.
- **ClinicCortex** — ativo preservado (congelado): futura camada de gestão, observabilidade e
  operação das verticais de saúde da Napse; pode evoluir para hub enterprise/multiunidade.
  Não usar como nome do primeiro SaaS público nem em código novo.
