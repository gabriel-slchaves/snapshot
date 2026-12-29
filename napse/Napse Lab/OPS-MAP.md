# OPS-MAP.md — Mapa operacional completo da Napse

> Operação de 1 founder + agentes (Codex/Claude) + NAF em construção. Coluna "Manual agora → automatiza depois" é a regra anti-over-engineering: **nada é automatizado antes de doer 3 vezes.** Dono provável: Gabriel em tudo no início; a coluna indica o 1º delegado (humano ou agente).

| Área | Objetivo | Dono 1º delegado | Ferramentas | Agentes/automações possíveis (depois) | Inputs → Outputs | Métricas | Riscos | Manual agora → automatiza depois |
|---|---|---|---|---|---|---|---|---|
| **Aquisição — Conteúdo** | Gerar demanda qualificada barata | Agente de conteúdo (rascunho) + founder (edição) | Notion, Typefully/Buffer, CapCut | Rascunho de post/roteiro a partir de bastidores reais; repurposing | bastidores de implantação → posts/vídeos | leads/semana por conteúdo, taxa cadastro newsletter | virar "guru de IA" sem casos | Escrever manual 60d → agente rascunha, humano publica |
| **Aquisição — Tráfego** | Leads previsíveis p/ diagnóstico | Gestor de tráfego freela (90d+) | Meta Ads, GA4, UTMs | relatório de campanha; alerta de CPL anômalo | verba+criativo → leads c/ UTM | CPL, CTR, lead→diagnóstico | escalar antes da oferta validada | Não rodar tráfego no mês 1; só após 3 vendas orgânicas |
| **Aquisição — Parcerias** | Canal indireto (contadores, consultores de clínica, BSPs) | Founder | Notion CRM | follow-up de parceiro | lista→acordos de indicação | indicações/mês | parceria que não indica (vaidade) | 100% manual 6m |
| **Aquisição — Prospecção** | Outbound cirúrgico em clínicas | Agente SDR (rascunho) + founder (envio) | WhatsApp, e-mail, Google Maps scraping leve | qualificação de lista; primeira mensagem personalizada (rascunho) | lista de clínicas → conversas | resposta %, reunião % | spam queima marca local | Mensagem manual 90d → agente rascunha |
| **Diagnóstico** | Vender e entregar A1 | Founder | roteiro padrão, gravador, planilha-modelo | agente que transcreve e pré-preenche o relatório; benchmark automático (Labs) | conversas+dados do cliente → relatório+proposta | diag/mês, diag→implantação % | virar consultoria infinita | Relatório manual nas 5 primeiras → template+agente |
| **Proposta & Fechamento** | Converter diagnóstico em contrato | Founder | modelo de proposta, contrato revisado por advogado | geração de proposta a partir do diagnóstico | diagnóstico → contrato assinado | win rate, ciclo (dias), ticket | desconto em pânico; escopo aberto | Sempre humano; agente só monta a minuta |
| **Onboarding** | Do contrato ao kickoff em ≤5 dias | Founder → playbook | checklist Notion, formulário de acessos | cobrança automática de pendências de acesso | contrato → ambiente pronto | dias até kickoff | cliente que some com os acessos | Checklist manual → lembretes automáticos |
| **Implantação** | Entregar A2–A4 com aceite | Founder (+freela sob demanda) | NAF (interno), WhatsApp BSP, agenda do cliente, CRM | os próprios agentes entregues; testes de regressão de prompt (evals NAF M5) | ambiente → operação no ar c/ critérios de aceite | semanas até go-live, retrabalho | escopo crescer; prometer integração que não existe | Playbook por escrito desde o cliente 1 |
| **Suporte** | Resolver problema do cliente rápido | Founder → Care | WhatsApp dedicado, fila no Notion/Linear | triagem de chamados; resposta a FAQ de operação | chamado → resolução | tempo 1ª resposta, reincidência | suporte engolir a agenda | Manual 90d → agente triagem + humano resolve |
| **Monitoramento** | Detectar degradação antes do cliente | NAF (M3 observabilidade) | Langfuse, alertas | alerta de queda de conversão/fila parada/custo anômalo | traces → alertas | uptime, custo/conversa, anomalias pegas | rodar às cegas (estado atual do NAF) | Olhar painel 1x/dia → alertas automáticos |
| **Retenção** | Renovação do Care | Founder | relatório mensal, call 30min | rascunho do relatório mensal automático | dados do mês → relatório+call | churn mensal, NPS | relatório virar spam ignorado | Relatório manual 3m → agente gera, humano comenta |
| **Expansão** | Upsell A2→A3/A4→A6 | Founder | matriz de oportunidades por cliente | detecção de oportunidade (volume↑, módulo não usado) | uso real → proposta de upsell | receita expansão/cliente | empurrar módulo sem dor | Manual |
| **Financeiro** | Cobrar, receber, margem visível | Founder | **Asaas** (BR, boleto/Pix) — Stripe só se internacionalizar | conciliação; aviso de inadimplência amigável (agente de cobrança D1) | contratos → recebíveis+margem | MRR real, inadimplência, margem/cliente | misturar caixa pessoal/empresa | Asaas manual → cobrança recorrente automática no mês 2 |
| **Relatórios internos** | Visão semanal do funil e da operação | Agente report-builder (NAF, pós-M4) | Notion, Linear, Asaas, Langfuse | o report-builder do catálogo de agentes | dados → relatório semanal | tempo p/ fechar relatório | métricas de vaidade | Manual 60d → agente |
| **Produto (MedCortex)** | Transformar playbook em SaaS | Founder + agentes de dev | repo separado pós-gate | — | playbooks de 5–10 clínicas → specs | clínicas no waitlist, % playbook repetido | construir antes do playbook | Só specs até o gate do NAF |
| **P&D (Labs)** | Benchmarks e experimentos viram ativos | Founder | NAF, Firecrawl (pós-gate), planilhas | benchmark-monitor (catálogo de agentes) | experimentos → relatórios públicos | citações/leads por relatório | P&D virar procrastinação sofisticada | 1 benchmark/trimestre, timebox |
| **Governança** | LGPD, contratos, responsabilidade clínica | Advogado parceiro | contrato-modelo, DPA, termos | auditoria de logs (NAF Audit) | operações → conformidade | incidentes (=0) | copy de saúde sem revisão; dados de paciente sem DPA | Revisão jurídica antes de escalar tráfego |
| **Métricas gerais** | Norte da operação | Founder | painel único (mesmo que planilha) | — | tudo acima → 1 página | ver abaixo | dashboard antes de dado | Planilha semanal → painel NAF (M7+) |

## Métricas-norte (poucas, reais)

**Comercial:** diagnósticos vendidos/mês · diag→implantação % · ticket médio · ciclo de venda.
**Recorrência:** MRR do Care · churn mensal · NPS.
**Entrega:** semanas até go-live · retrabalho pós-aceite · tempo de 1ª resposta de suporte.
**Economia da IA:** custo LLM por cliente/mês (NAF M2-M3) · margem por cliente.
**Proibido como norte:** seguidores, impressões, nº de agentes criados, nº de features do NAF.

## Sequência de automação (regra dos 3 hits)

1. **Mês 1–2:** tudo manual com playbook escrito. 2. **Mês 2–3:** cobrança (Asaas) e lembretes de onboarding. 3. **Mês 3–4:** relatório interno semanal e rascunho do relatório de cliente (agente report-builder, NAF pós-M4). 4. **Mês 4–6:** triagem de suporte, alertas de monitoramento (NAF M3), SDR-rascunho. 5. **Sempre:** o que tocar cliente final em saúde mantém humano no loop.
