# Matriz de Autonomia (A0–A3)

| Campo | Valor |
|---|---|
| **Propósito** | Substituir o binário "tem/não tem humano" por níveis explícitos de autonomia por ação |
| **Escopo** | Níveis, atribuição por classe de ação, processo de subida de nível |
| **Dono** | Fundador (níveis) · dono do agente (atribuição) |
| **Status** | ativo |

## Níveis
| Nível | Significado | Exemplo |
|---|---|---|
| **A0** | Só humano. Agente nem propõe | mudança de tese, contrato, conduta clínica |
| **A1** | Agente propõe, humano aprova ANTES | escrita externa (Notion/Linear), reconciliação, publicar relatório |
| **A2** | Agente age, humano audita DEPOIS (amostral + alertas) | responder FAQ administrativa, confirmar agenda, lembretes |
| **A3** | Agente age e se auto-monitora (eval contínuo); humano vê exceção | indexar memória, gerar episódio, classificar rota |

## Regra de negócio
QUANDO um agente executar ação SE a ação não tiver nível atribuído ENTÃO tratar como A1 EXCETO leitura pura (A3) REGISTRANDO `policy.violated` se nível for excedido. **Subida de nível** exige: 30 dias no nível atual + scorecard PASS + taxa de correção humana <5% + aprovação do dono (A1).

## Atribuições iniciais (resumo)
Saúde/clínico: A0 sempre · pagamento/cobrança efetiva: A1 · mensagens administrativas a cliente final: A2 (após piloto A1) · memória interna/episódios: A3 · escrita externa em sistemas de registro: A1 (regra NOF).

## Eventos de entrada
`agent.escalated` · `policy.violated` · revisão mensal por agente.

## Requisitos de memória
Matriz é memória semântica `claim_type=política`; histórico de subidas/descidas é episódica.

## Limites
Nível é por **ação**, não por agente (um agente pode ter A2 numa ação e A0 noutra).

## Aprovação humana
Mudar nível de uma ação: dono do agente + registro. Criar A4 (autonomia total): proibido nesta fase.

## Métricas
% ações por nível · interventions/100 runs · tempo médio de aprovação A1 (se >24h, gargalo).

## Riscos
Subir nível por conveniência sob pressão → exigência dos 30 dias é dura; rebaixar é grátis e sem cerimônia.

## Dependências / OQ
Depende: Scorecards, eventos. OQ: A2 para WhatsApp de cliente final exige piloto de quantas conversas? (proposta: 200).
