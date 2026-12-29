# Mapa de Ativos e Pipeline de Promoção

| Campo | Valor |
|---|---|
| **Propósito** | Registro oficial dos ativos da Napse e da regra que promove repetição a produto |
| **Escopo** | Ativos, papéis, estágios e o pipeline. Preços/detalhe de oferta: offers-lab/OFFERS.md |
| **Dono** | Fundador |
| **Status** | ativo |

## Mapa de ativos
| Ativo | Gera | Estágio | Página |
|---|---|---|---|
| Napse Studio | caixa | ativo (oferta fundadora) | 15-oferta-studio |
| Napse Agents | conversão | demo ativa | 15-oferta-agents |
| Napse Care | recorrência | ativo (acoplado a implantação) | OFFERS A5 |
| Napse Academy | autoridade | nascendo (newsletter) | OFFERS C2/C3 |
| Napse Labs | prova técnica | nascendo (1º benchmark) | OFFERS C1 |
| NAF | margem | interno (M1–M7) | PRD/Espec |
| CortexOS | velocidade futura | congelado até gate | página 11 |
| MedCortex | produto/escala | waitlist + specs | página 12 |

## Pipeline de promoção (a regra de ouro da casa)
```
repetição observada (3×, episódios)          [evidência]
  → playbook/checklist (memória procedimental, Git)   [dono]
    → template parametrizado                  [versão]
      → skill executável                      [eval que reprova]
        → ativo de oferta (entra no OFFERS)   [preço + prova]
          → módulo de produto (≥5× , <20% custom)  [contrato de software]
```

## Regra de negócio
QUANDO uma entrega se repetir 3× SE houver episódios registrados ENTÃO abrir candidato de promoção com dono EXCETO domínio clínico (A0) REGISTRANDO `memory.promoted` a cada estágio. Pular estágio = proibido (é assim que nasce castelo).

## Eventos de entrada
`mission.done` · `engagement.*` (Studio) · `memory.promoted`.

## Requisitos de memória
O pipeline É o mecanismo de consolidação procedimental do NAF aplicado ao negócio.

## Aprovação humana
Promoção a ativo (preço público): fundador (A0). Demais estágios: A1.

## Métricas
candidatos abertos/mês · taxa de chegada a skill · receita por ativo · custo de implantação (deve cair a cada promoção — é a tese sendo medida).

## Riscos / Dependências / OQ
Risco: promover por entusiasmo sem 3×. Depende: episódios (NAF), Catálogo de Agentes. OQ: skill de cliente específico pode ser promovida a geral? (regra de anonimização a definir com 09).
