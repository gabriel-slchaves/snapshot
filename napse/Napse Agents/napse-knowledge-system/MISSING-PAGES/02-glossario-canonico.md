# Glossário Canônico (página fina — fonte: Especificação Técnica §2)

| Campo | Valor |
|---|---|
| **Propósito** | Ponto único de acesso aos nomes oficiais; evita re-duplicação |
| **Escopo** | Aponta para o glossário da Espec Técnica e adiciona termos de negócio que faltavam lá |
| **Dono** | Fundador (curadoria: agente knowledge-management quando ativo) |
| **Status** | ativo |

## Regra de negócio
QUANDO um termo novo aparecer em doc/código/oferta SE não estiver aqui ENTÃO criar entrada antes de usar EXCETO rascunhos privados REGISTRANDO `memory.written`. **Um conceito = um nome.**

## Termos técnicos (fonte: Espec Técnica — não duplicar, linkar)
NAF · NAF Runtime · NAF Memory · Kernel Services · Core Skills · Napse Core · Coordinator · Graphify · NOF · CortexOS · verticais. Mortos: ClinicCortex, "SDK skills", "Cortex Runtime", **"Napse OS"** (novo óbito — colide com CortexOS).

## Termos de negócio (novos nesta página)
- **Ativo:** unidade com papel declarado (caixa/recorrência/autoridade/margem).
- **Oferta:** dor+promessa+mecanismo+preço+prova+motivo de recorrência.
- **Produto:** oferta repetida ≥5× com <20% customização, contratada como software.
- **Pipeline de promoção:** repetição→playbook→template→skill→ativo→produto.
- **Memórias (4):** semântica · episódica · procedimental · analítica.
- **Claim types (5):** fato · evidência · hipótese · opinião · política.
- **Autonomia A0–A3:** ver Matriz de Autonomia.
- **Care:** operação assistida mensal.
- **Scorecard:** os 7 checks de avaliação de agente.
- **Rótulos de honestidade:** real · simulação · meta · hipótese.

## Eventos de entrada
`memory.written` com tipo=termo; revisão em todo gate de release.

## Métricas / Riscos / Aprovação
Métrica: conflitos de nomenclatura detectados/mês (alvo 0). Risco: glossário desatualizar → curadoria do agente KM (etapa 2). Mudar termo canônico: A0 (fundador).
