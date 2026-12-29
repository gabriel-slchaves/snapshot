# STRATEGY.md — Tese e estratégia comercial da Napse

> Gerado em 2026-06-10. Fora do repo do NAF (referência estratégica apenas). Tudo que é número aqui é **hipótese** até validação (ver VALIDATION.md).

---

## 1. Análise crítica antes de tudo (as 12 perguntas)

1. **Melhor posicionamento hoje:** a Napse não é "plataforma de IA" — ainda não tem produto maduro. O posicionamento vendável agora é **operadora de IA para negócios de atendimento intensivo (começando por clínicas)**: "implantamos e operamos seu atendimento, agenda e follow-up com agentes — você vê o resultado num painel". Vende-se **operação**, não tecnologia.
2. **Primeira oferta ao mercado:** Diagnóstico Operacional pago → Implantação de funil WhatsApp+agenda+follow-up (Napse Studio). É high-touch, usa o que já existe e gera caixa em semanas.
3. **Caixa sem produto pronto:** diagnóstico pago + implantação done-for-you + operação assistida mensal. O NAF roda por baixo, invisível — cliente compra resultado.
4. **Produto depois:** MedCortex nasce do playbook de 5–10 clínicas operadas (não antes); Napse Agents vira serviço produtizado; NAF só vira produto se um dia sobrar demanda externa comprovada.
5. **Risco de over-engineering:** construir NAF/CortexOS à frente de clientes pagantes (o diagnóstico do repo mostrou exatamente isso: 4 stores, superfícies quádruplas, zero LLM). Regra: **feature nova no NAF só quando uma operação pagante precisar dela.**
6. **Risco de parecer genérico:** "automatize seu negócio com IA" é mar vermelho (toda agência diz isso). Antídoto: dor específica e nomeada — *"lead respondido em 1 minuto"*, *"no-show caindo"*, *"follow-up que nunca esquece"*.
7. **Risco de vender IA demais e operação de menos:** prometer "agentes inteligentes" e entregar chatbot. Antídoto: prometer **processo coberto ponta a ponta** (lead→resposta→agenda→lembrete→pagamento→relatório) com IA como meio.
8. **Diferenciação real:** (a) verticalização em saúde com cuidado regulatório; (b) modelo "implantamos E operamos" vs ferramenta self-serve; (c) infra própria (NAF) que reduz custo marginal e gera observabilidade por cliente; (d) relatório de canal→receita que dono de clínica nunca teve.
9. **Dores de clínica mais fortes (ordem de força):** lead do tráfego pago esfriando no WhatsApp · no-show · paciente sem follow-up pós-primeira conversa · recepção sobrecarregada · zero visão de qual canal traz paciente.
10. **Dores de founder/operação mais fortes:** operação dependente do dono · processos na cabeça das pessoas · pagam tráfego sem saber converter · querem IA e não sabem por onde começar.
11. **Comunicar publicamente:** Napse Studio (oferta), Napse Agents (demonstração), MedCortex (waitlist/visão), Academy/Labs (autoridade). Métricas só reais ou rotuladas como simulação.
12. **Manter interno:** NAF (detalhes, roadmap M1–M7, roteamento de custo), CortexOS (kernel), margens, playbooks de entrega. Externamente, NAF/CortexOS aparecem só como "infraestrutura própria da Napse" — diferencial, nunca promessa.

---

## 2. Teses

**Tese Napse.** Holding operacional AI-first: transformar operações reais (começando pela própria e pela de clínicas) em ativos digitais recorrentes. Receita de serviço financia a construção de produto; produto consolida recorrência; infra própria comprime custo. Recorrência nasce de cobrir processos críticos ponta a ponta — nunca de lock-in.

**Tese NAF.** Framework interno de orquestração (agentes LangGraph, memória, integrações MCP, observabilidade, roteamento de modelo por custo). Função estratégica: **margem e padronização** — cada implantação do Studio fica mais barata e mais rápida porque o NAF acumula capacidade. Não é produto agora; é a fábrica. Estado real: em construção (1º agente real previsto no M4 do roadmap interno) — mais um motivo para vender serviço, não plataforma.

**Tese CortexOS.** O que se repetir em ≥2 produtos/operações (tenants, permissões, agentes, fluxos, auditoria, cobrança, dashboards) é extraído do NAF para o CortexOS. É camada de engenharia, não conceito comercial. Público externo só ouve "infraestrutura Napse". Só nasce após o gate interno (CI/CD + deploy + evals).

**Tese MedCortex.** SaaS vertical para clínicas que cobre a operação: atendimento (WhatsApp oficial + site), triagem **administrativa**, agenda, financeiro, relatórios. Vende-se "operação de clínica eficiente", não "chatbot". Nasce do playbook das clínicas operadas pelo Studio — o Studio é o laboratório pago do MedCortex. Fronteira regulatória dura: nada de conduta clínica, diagnóstico ou promessa de saúde; triagem é roteamento administrativo com escalação humana obrigatória.

---

## 3. Matriz de ativos

| Ativo | Papel | Gera | Estágio | Vende-se? |
|---|---|---|---|---|
| **Napse Studio** | Implantação high-touch + diagnóstico | **Caixa** | AGORA | Sim — oferta principal |
| **Napse Agents** | Linha de agentes especializados (demo→entrada) | Conversão | AGORA (produtizado a partir do Studio) | Sim — porta de entrada |
| **Operação Assistida** (Studio recorrente) | Monitoramento+otimização mensal | **Recorrência** | AGORA | Sim — o "porquê pagar todo mês" |
| **Napse Academy** | Conteúdo, workshops, comunidade | **Autoridade**/distribuição | DEPOIS (90d) | Sim — barato/grátis |
| **Napse Labs** | Benchmarks, relatórios, P&D | Autoridade técnica + insumo de produto | DEPOIS | Indireto |
| **NAF** | Fábrica interna (orquestração) | **Margem** | INTERNO | Não (cedo demais) |
| **CortexOS** | Kernel reutilizável | Velocidade de produto | INTERNO/FUTURO | Não |
| **MedCortex** | SaaS vertical clínicas | **Produto/escala** | FUTURO (waitlist agora, build pós-playbook) | Waitlist sim; venda depois |

**Sequência:** Studio gera caixa e aprendizado → Agents padroniza a entrada → Operação Assistida segura a receita → Academy/Labs geram demanda → NAF barateia tudo → playbook vira MedCortex → CortexOS sustenta as próximas verticais.

---

## 4. Promessas

**Permitidas (fortes e responsáveis):**
- "Lead respondido em menos de 1 minuto, 24/7, no WhatsApp oficial."
- "Nenhum paciente esquecido: follow-up e lembrete automáticos com escalação humana."
- "Você passa a saber qual canal traz paciente — e quanto custa cada um."
- "Implantação em X semanas com critérios de aceite por escrito."
- "Redução de trabalho manual da recepção" (medida antes/depois, sem % inventado).
- "Se não fizer sentido no diagnóstico, devolvemos/abatemos" (garantia de risco invertido no diagnóstico).

**Proibidas:**
- Resultado garantido ("+40% de faturamento", "zero no-show").
- Qualquer promessa clínica ("triagem médica por IA", "diagnóstico", "orientação de saúde").
- "Substitua sua recepção" (vende medo, gera churn; o frame é "tire o repetitivo da recepção").
- "Revolucione seu negócio com IA" e variantes genéricas.
- Métricas de clientes/cases inexistentes (toda métrica de exemplo leva rótulo "simulado").

---

## 5. Riscos de posicionamento

1. **Virar "mais uma agência de IA"** → mitigar com vertical (saúde), garantia estruturada e relatório proprietário.
2. **Vender MedCortex antes de existir** → waitlist honesta ("em construção com clínicas fundadoras").
3. **NAF confundir o mercado** ("vocês vendem framework?") → NAF não aparece em material comercial como produto.
4. **Promessa regulatória em saúde** → revisão de copy por advogado antes de escalar tráfego; separação visível atendimento administrativo × conteúdo sensível.
5. **Métricas do mockup atual** (MRR R$250K+, 28 clientes, 112 agentes nas imagens de referência) — se publicadas sem rótulo, destroem credibilidade. Nas landings deste lab, tudo isso está marcado "simulação/meta".

---

## 6. Decisão recomendada

Ir ao mercado em 30 dias com **Studio (diagnóstico pago + implantação "Recepção que não perde paciente") + Operação Assistida mensal**, usando Agents como demo de entrada e MedCortex como waitlist. Academy/Labs começam como newsletter quinzenal + 1 benchmark público. NAF segue interno no roadmap M1–M7 já definido — cada cliente do Studio vira requisito real para o NAF, na ordem certa.
