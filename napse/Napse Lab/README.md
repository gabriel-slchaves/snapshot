# napse-offers-lab

Laboratório de ofertas, posicionamento e landing pages da Napse. **Pasta isolada — nada aqui toca o repositório do NAF** (`Desktop/naf sdk`), que foi usado apenas como contexto estratégico.

## O que foi gerado

| Arquivo | Conteúdo |
|---|---|
| `STRATEGY.md` | Teses (Napse/NAF/CortexOS/MedCortex), matriz de ativos, promessas permitidas×proibidas, riscos, decisão recomendada |
| `OFFERS.md` | 10 ofertas em 4 categorias (caixa, recorrência, autoridade, produto) com dor, mecanismo, preço-hipótese, objeções e maturidade |
| `POSITIONING.md` | Posicionamento por ativo, comparação com Verboo/Activepieces/Flowise/AgentixLabs/Ops+AI, narrativas por público, regras anti-confusão |
| `OPS-MAP.md` | Mapa operacional completo (19 áreas): dono, ferramentas, agentes possíveis, métricas, o que fica manual |
| `LANDING-BRIEF.md` | Briefing das 5 landings (objetivo, público, hero, seções, provas, objeções) |
| `COPY-BANK.md` | 30 headlines, 30 subheadlines, 20 CTAs, 20 promessas, 20 provas, 20 objeções+respostas, slogans, nomes |
| `VALIDATION.md` | 7 hipóteses com critérios de morte/continuidade, públicos×canais, roteiros de entrevista |
| `landing-variations/` | 5 protótipos HTML/CSS/JS estáticos + design system compartilhado |

## Como rodar as landings

Sem build, sem dependência. Abra qualquer `index.html` no navegador:

```
landing-variations/landing-napse-home/index.html        (institucional · dark)
landing-variations/landing-studio/index.html            (implantação/caixa · light, com calculadora)
landing-variations/landing-agents/index.html            (biblioteca de agentes · dark)
landing-variations/landing-medcortex/index.html         (vertical clínicas · light, waitlist)
landing-variations/landing-roadmap-interactive/index.html (painel vivo · tabs de cenário + timeline clicável)
```

As páginas linkam entre si. Design system em `landing-variations/assets/` (`napse.css` com temas dark/light via `data-theme`, `napse.js` com reveal, tabs de cenário e calculadora). Identidade extraída das suas imagens: verde #10B981/mint, dark profundo, glass cards, métricas em destaque, trefoil como marca (o astronauta das imagens foi substituído por um "core" SVG animado — troque por foto/render real quando tiver o asset).

## O que é hipótese (precisa validação)

- **Todos os preços** (faixas em OFFERS.md e nas landings).
- **Todas as metas dos cenários** do roadmap (15/40/100 clientes — rotuladas na própria página).
- Dor nº1 = lead esfriando no WhatsApp (H7 do VALIDATION.md — confirmar em entrevista).
- Willingness de R$397–997/mês para MedCortex.
- Conversão diagnóstico→implantação ≥40%.

## O que é fato (do contexto NAF/auditoria)

- NAF está em construção (roadmap interno M1–M7); por isso as landings **não vendem plataforma** — vendem operação.
- CortexOS não existe como código; aparece só como "infra futura" em página de planejamento.
- Não há clientes/cases reais ainda — nenhuma landing inventa um; a fase é "fundadora" explícita.

## Próximos passos recomendados

1. Revisar STRATEGY.md e decidir o posicionamento ("operadora de IA" vs alternativas do COPY-BANK §posicionamentos).
2. Escolher 1 headline de hero por landing (A/B fica para depois — agora é decisão).
3. Validar preços nas 5 primeiras conversas (VALIDATION.md, H1–H3).
4. Plugar formulário real nos CTAs (hoje são placeholders `#`).
5. Revisão jurídica do copy de saúde (MedCortex/Studio) antes de tráfego.
6. Quando tiver o render do astronauta, substituir o core SVG nos heros.
7. Mover esta pasta para um repo próprio (`napse-growth`) quando virar oficial.
