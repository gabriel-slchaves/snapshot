# Arquitetura de Governança

| Campo | Valor |
|---|---|
| **Propósito** | Como as peças de governança se encaixam: quem aprova o quê, com qual evidência, deixando qual rastro |
| **Escopo** | Governança de agentes, memória, custo, dados e publicação. Não cobre societário |
| **Dono** | Fundador |
| **Status** | ativo |

## As 6 camadas
1. **Identidade & acesso** — Workspace/ApiKey/RBAC + RLS (M6); agente tem identidade própria (nunca "usuário genérico").
2. **Política** — `.napse/policies/*` + claim_type=política no Notion; formato QUANDO/SE/ENTÃO/EXCETO/REGISTRANDO.
3. **Autonomia** — matriz A0–A3 por ação (página 08).
4. **Avaliação** — scorecards 7-checks como porta de ativação/release (página 07).
5. **Auditoria** — eventos imutáveis (`naf_events`) + traces (Langfuse) + episódios; correlação ponta a ponta.
6. **Publicação** — checklist de honestidade (real/simulação/meta/hipótese) antes de qualquer material externo.

## Regra de negócio (fluxo de aprovação)
QUANDO ação sensível for requisitada SE nível=A0/A1 ENTÃO criar pedido com contexto+evidência+recomendação e aguardar humano EXCETO emergência declarada (registrar e revisar em 24h) REGISTRANDO `policy.*`. Escrita em sistema de registro externo (Notion/Linear/agenda do cliente): sempre A1 com evento de auditoria (regra NOF vigente).

## Eventos de entrada
`policy.violated` · `eval.failed` · `cost.budget_exceeded` · `agent.escalated`.

## Ferramentas
NAF (policies/evals/eventos) · Langfuse · CI gates · contratos/DPA.

## Requisitos de memória
Toda aprovação/exceção vira episódica; políticas são semânticas com dono/vigência; limiares são analíticos (revisados com dados).

## Limites
Governança não é burocracia decorativa: política sem evento que a teste em 90d é candidata a remoção (a lição do processo `.napse` que consumia mais do que produzia).

## Aprovação humana
Mudança nesta arquitetura: A0.

## Métricas
tempo de aprovação A1 · exceções de emergência/mês (alvo ~0) · políticas testadas por evento (%) .

## Riscos / Dependências / OQ
Risco: teatro de governança (regra que ninguém executa). Depende: 07, 08, 09, M3/M5/M6. OQ: comitê de revisão quando houver 2º humano no time.
