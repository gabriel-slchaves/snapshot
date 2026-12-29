# GAP-ANALYSIS.md — O que existe, falta, duplica e confunde

## 1. Duplicações e conflitos (com nomenclatura canônica proposta)

| Conflito | Onde | Canônico proposto | Por quê |
|---|---|---|---|
| "Napse OS" (página vazia) × CortexOS | hub Napse Digital | **matar "Napse OS"** — o kernel se chama CortexOS | dois nomes de "OS" geram a colisão que matou ClinicCortex |
| DNA Visual ×2 | raiz + sob ClinicCortex | manter o da raiz; arquivar o legado | fonte única |
| ClinicCortex (hub + verticais antigas + anexo v1) | seção SaaS | arquivar como `_legado/` ou mover verticais para página "Linha Cortex (futuro)" | nome morto desde NAPSE-5; ainda navegável e confunde |
| "memória do sistema" descrita em 3 lugares (Espec, Boas práticas, Arquitetura Técnica) | — | página única **Modelo de Memória do NAF** (MISSING-PAGES/05) | hoje não há definição dos TIPOS de memória, só dos stores |
| Skills (3 sentidos já resolvidos) | resolvido 06-09 | Core Skills / Kernel Services / db Skills→"Catálogo de Core Skills" | manter vigilância |
| EsteticCortex aparece só no hub legado | ClinicCortex | decidir: entra na linha futura ou morre | lista oficial hoje: Med/Vet/Psic/Fisio/Nutri |

## 2. Incompletas / vazias

Napse Studio, Napse Agents, Napse Academy, Napse Labs, CortexOS, Napse OS (⬜ no Notion) — sendo que **a substância já existe** no `napse-offers-lab` (Studio/Agents/Academy/Labs) e nos critérios de gate (CortexOS). Gap é de publicação, não de pensamento. Second Brain: hub sem sistema documental.

## 3. Lacunas estruturais (não existe em lugar nenhum)

1. **Tese da Napse como página** — está espalhada (PRD, offers-lab, artigo).
2. **Modelo de memória por TIPO** (semântica/episódica/procedimental/analítica) — o código já tem 2,5 tipos; doc não nomeia nenhum.
3. **Taxonomia de entidades e eventos** — contratos do repo cobrem parte; Notion nada.
4. **Matriz de autonomia** (o que o agente pode fazer sozinho, por nível) — hoje é binário HITL/não-HITL.
5. **Scorecard de avaliação padronizado** — evals YAML existem sem rubrica de negócio (7 checks).
6. **Matriz de riscos** estilo NIST (GOVERN/MAP/MEASURE/MANAGE traduzido).
7. **Critérios objetivos de extração do CortexOS** — "gate: CI/CD+deploy+evals" é necessário mas não suficiente; falta a regra "repete em ≥2 contextos".
8. **Benchmark MedCortex** — Greenbook muda o jogo (ver MISSING-PAGES/12): incumbente forte no clínico-assistencial; a brecha da Napse é o **operacional-comercial** (lead→agenda→receita), não o prontuário.
9. **Pipeline de promoção de ativos** (repetição→template→skill→ativo→produto) — praticado implicitamente, nunca escrito como regra.
10. **Operating model + loops operacionais** — OPS-MAP existe no offers-lab; falta o loop de aprendizagem (feedback→memória→skill).
11. **Glossário canônico fora da Espec** — existe dentro da Espec Técnica; ok, mas precisa de página própria linkável (decisão: manter na Espec e criar alias? → criar página fina que aponta, sem duplicar conteúdo).
12. **Conexão artigo↔tese↔operação** — o artigo do fundador não está no Notion e não conecta com nada.

## 4. Desalinhamentos doc × realidade (restantes pós-correção de 06-09)

- Arquitetura Técnica ainda descreve camadas Cortex como se fossem o plano imediato (banner mitiga; reescrita completa pendente).
- Páginas de marca (DNA Visual) listam ativos que não têm página de definição.
- O ROADMAP do mockup dark (imagens) usa métricas como reais (MRR R$250K+, 28 clientes) — **nunca publicar sem rótulo** (regra já firmada).

## 5. Padrões implícitos já praticados (insumo do PATTERN-SYSTEM)

(a) tudo-vira-checkpoint (`.napse/progress.md`); (b) decisão mora em comentário/ADR, não em prosa; (c) trust levels e quarentena na memória; (d) "regra dos 3 hits" para automatizar; (e) handoff com contrato (next_agent); (f) demo-antes-de-venda; (g) rotulagem de simulação; (h) kernel×processo×vertical; (i) episódio ao fim de missão; (j) eval como porta de ativação.
