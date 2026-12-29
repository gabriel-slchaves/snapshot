# Critérios de Extração do CortexOS

| Campo | Valor |
|---|---|
| **Propósito** | Regra objetiva que decide quando algo sai do NAF e vira kernel CortexOS |
| **Escopo** | Critérios, processo e anti-critérios. Não é roadmap do CortexOS |
| **Dono** | Fundador + Eng |
| **Status** | ativo |

## Pré-condição global (gate, já vigente)
CI/CD completo + deploy comprovado + evals reais no NAF (pós-M7) **+ 1ª receita recorrente estável**. Antes disso: zero extração.

## Critérios por componente (TODOS obrigatórios)
1. **Repetição:** usado em ≥2 contextos distintos (ex.: operação interna + cliente Studio; ou 2 verticais).
2. **Estabilidade:** interface sem mudança incompatível por 60 dias.
3. **Generalidade:** zero conhecimento de domínio embutido (teste: serve a uma vertical não-saúde sem fork?).
4. **Eval própria:** suite que pode reprovar o componente isolado.
5. **Dono e consumidor:** quem mantém + quem consome (≥2) declarados.

## Candidatos atuais (avaliação honesta)
| Componente | Critérios atendidos | Veredito |
|---|---|---|
| contratos (`naf_sdk.contracts`) | 1✓(api/mcp/cli) 2✓ 3✓ 4 parcial 5✓ | mais próximo |
| NAF Memory (tipos+gates) | 1 parcial (1 contexto real) 3✓ | aguarda 2º contexto |
| patterns LangGraph | 3✓ 4✓ | aguarda uso em produção |
| model-routing | não existe ainda (M2) | — |
| control plane/demo, Coordinator, `.napse` | falham no 3 (específicos) | nunca extrair |

## Regra de negócio
QUANDO componente atender aos 5 critérios SE o gate global estiver aberto ENTÃO propor extração via ADR com plano de migração EXCETO pressa comercial (anti-critério) REGISTRANDO decisão. **Anti-critérios:** extrair para "parecer plataforma"; extrair antes da 2ª repetição; extrair com fork de domínio.

## Métricas
componentes extraídos que sobreviveram 6 meses sem reabsorção (alvo 100%).

## Riscos / Dependências / OQ
Risco: kernel prematuro = dois repositórios para manter sozinho. Depende: M1–M7, 1ª vertical. OQ: CortexOS como repo separado ou workspace no monorepo? (decidir na 1ª extração, com ADR).
