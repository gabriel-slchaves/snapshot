# Operating Model da Napse

| Campo | Valor |
|---|---|
| **Propósito** | Como a empresa roda semana a semana: papéis, ritmos, decisões e onde os agentes entram |
| **Escopo** | Modelo operacional. Detalhe por área: offers-lab/OPS-MAP.md (não duplicar) |
| **Dono** | Fundador |
| **Status** | ativo |

## Papéis (hoje: 1 humano + agentes)
**Fundador** = vendedor, entregador, decisor A0/A1. **Agentes build-time** (Codex/Claude sob Coordinator) = dev sob NOF. **Agentes runtime** (a partir de M4) = catálogo 06. **1º delegado humano**: freela de entrega (mês 3 do cenário equilibrado).

## Ritmos
| Ritmo | Conteúdo | Saída |
|---|---|---|
| Diário (15min) | fila de exceções (A1 pendentes), alertas | aprovações |
| Semanal (1h) | funil comercial + scorecard de operação + custo IA | relatório interno (agente report-builder pós-M4) |
| Mensal | revisão de riscos (09) + autonomia (08) + Care reviews de cliente | ajustes + churn check |
| Trimestral | tese (01) vs números + benchmark (12) + matar/promover ofertas | decisões A0 |

## Loop mestre (liga operação→memória→produto)
`vender → entregar → registrar episódios → consolidar (3×) → promover skill → baratear próxima entrega → medir → repetir`. O loop é a empresa; tudo que não o alimenta é distração.

## Regra de negócio
QUANDO uma semana terminar SE o ritual semanal não rodou ENTÃO bloquear novos compromissos até rodar EXCETO semana de go-live de cliente REGISTRANDO checkpoint. Decisão fora de ritual → registra no Linear/ADR do mesmo jeito.

## Eventos de entrada / Ferramentas
`mission.done`, `payment.*`, `eval.*` · Notion (regras) + Linear (execução) + Asaas (caixa) + NAF (memória/painéis).

## Requisitos de memória
Rituais escrevem episódica (atas de 5 linhas) e analítica (números da semana); decisões viram semântica `claim_type=política`.

## Limites / Aprovação
Não é org chart futuro (sem contratação fictícia). Mudança de ritmo: A0.

## Métricas
aderência aos rituais (%) · idade média da fila A1 · horas founder em repetitivo (deve cair).

## Riscos / Dependências / OQ
Risco: ritual virar teatro → cada ritual tem saída obrigatória. Depende: 15-loops, OPS-MAP. OQ: quando o diário vira async (agente preparando a pauta)?
