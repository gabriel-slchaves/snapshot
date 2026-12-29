# COMPANY-STRATEGY-REVIEW.md — Revisão da estratégia da Napse

> Consolida e revisa STRATEGY.md (offers-lab) à luz da tese de memória e do benchmark Greenbook. FATO/INF/REC marcados onde importa.

## 1. Respostas diretas

- **O que a Napse vende hoje:** cobertura operada de processos de atendimento/agenda/receita (Studio: diagnóstico→implantação→Care). Nada de plataforma.
- **Fica como serviço:** diagnóstico, implantação, operação assistida, relatórios comentados, workshops.
- **Fica interno:** NAF (memória+governança+orquestração), CortexOS, playbooks de entrega, model-routing, margens.
- **Pode virar produto:** MedCortex (após playbook 5–10 clínicas) · Napse Agents self-serve (após demo provar conversão) · Painel do Dono (após 3+ operações padronizadas).
- **Kernel:** o que repetir em ≥2 contextos: tenancy, agentes, memória governada, eventos, auditoria, billing, dashboards → CortexOS.
- **Vertical:** schema+agentes+fluxos+UX de um domínio (MedCortex primeiro; Vet/Psic/Fisio/Nutri depois — EsteticCortex: decidir ou matar).
- **Construir antes:** roadmap M1–M7 do NAF (LLM→observabilidade→agente real→evals→auth→MCP) + 1ª receita do Studio. **Operação antes do produto; dados antes do módulo; padrão antes da abstração; eval antes da escala; governança antes da autonomia alta** — esta lógica está correta e já é regra (NOF).
- **Over-engineering (lista viva):** CortexOS antes de 2 contextos · builder low-code · 4 stores no default (já corrigido) · automação antes de 3 repetições · "Napse OS" como conceito paralelo · qualquer feature do NAF sem operação pagante esperando por ela.

## 2. A tese mais defensável de mercado

> **"A Napse opera processos com agentes que lembram, aprendem e prestam contas — e cada operação coberta torna a próxima mais barata."**

Defensável porque: (1) o ativo cumulativo é a **memória operacional governada** (dado proprietário + procedimentos destilados), não o modelo nem o builder; (2) o modo de entrega (implantar **e operar**) gera o dado que o self-serve nunca vê; (3) o pipeline repetição→skill→produto converte serviço em software com evidência, não com aposta.

**Como não parecer agência de automação:** vertical declarada, garantia estruturada, relatório proprietário, fronteira clínica por contrato, preços públicos por faixa — e a memória: agência entrega projeto; a Napse entrega um sistema que **fica mais inteligente por cliente**.
**Como não parecer builder de agentes:** nunca vender canvas/ferramenta; vender resultado de processo; NAF invisível no comercial ("infraestrutura própria"); Flowise/Activepieces são fornecedores de categoria diferente, não concorrentes a imitar.

## 3. Impacto do benchmark Greenbook no MedCortex (NOVO — FATO da pesquisa)

Greenbook Pro = "consultório completo com IA #1 (HealthBench)" por R$300–500/mês, com agenda+prontuário+prescrição+teleconsulta+transcrição+financeiro+secretária virtual. **Conclusões:** (a) competir de frente no clínico-assistencial (prontuário/prescrição/transcrição) é guerra perdida agora; (b) a brecha da Napse é o **operacional-comercial**: aquisição→WhatsApp→conversão→agenda cheia→follow-up→receita→relatório de canal — exatamente o que o Studio já opera e o Greenbook não enfatiza; (c) MedCortex reposiciona: **"o sistema da operação e do crescimento da clínica"**, integrável a prontuários existentes (inclusive Greenbook) em vez de substituí-los; (d) preço-alvo R$397–997 segue plausível se o valor for receita, não prontuário. REC: atualizar a página/waitlist do MedCortex com esse recorte (MISSING-PAGES/12).

## 4. Sequência estratégica (confirmada)

`Studio gera caixa+dados → NAF M1–M7 vira memória/eval/custo reais → Care consolida recorrência → playbook → MedCortex (recorte operacional-comercial) → gate → CortexOS → 2ª vertical`. Critério de avanço entre etapas: sempre um número (receita, retenção, repetição), nunca vontade.

## 5. Riscos estratégicos top-5

1. Founder único vendendo+entregando (gargalo) → playbook desde o cliente 1; freela mês 3.
2. Greenbook/incumbentes descendo para o operacional-comercial → velocidade no nicho + memória local como moat.
3. Promessa clínica acidental → revisão jurídica, bloqueio por sistema.
4. NAF voltar a crescer para dentro (feature sem cliente) → regra: backlog do NAF só recebe item com issue de cliente/operação ligada.
5. Métrica simulada publicada como real → rótulo obrigatório (já é política).
