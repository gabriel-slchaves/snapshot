# BUSINESS-REQUIREMENTS.md — Cognição, Subjetividade e Criatividade como requisitos

> Nada aqui é filosofia solta: cada conceito vira definição operacional → impactos → requisitos (RF/RNF) → anti-requisitos → critérios de avaliação. IDs para rastreio em issues.

---

## 1. COGNIÇÃO

**Definição operacional:** capacidade do sistema de perceber eventos, priorizar o que importa, lembrar do relevante, raciocinar sob política, decidir com custo conhecido e aprender com o resultado. Ciclo: `percepção → atenção → memória → raciocínio → decisão → ação → feedback`.

**Impactos:** Produto — cobertura de processo (não chat); cada etapa do ciclo é um módulo vendável (captura, priorização, relatório). UX — usuário vê *por que* o agente decidiu (citação, evidência, custo). Arquitetura — os 7 módulos do NAF-MEMORY-SYSTEM são o ciclo cognitivo materializado. Governança — cada etapa tem gate próprio.

**Requisitos funcionais:**
- COG-RF1 Captura: todo canal conectado emite eventos tipados (taxonomia 1.2) com ator/tenant/correlação.
- COG-RF2 Atenção: fila priorizada por política (urgência percebida, valor, SLA); context pack com orçamento de tokens — atenção é budget, não vibe.
- COG-RF3 Memória: leitura híbrida com filtros de trust/scope/frescor (já existe); escrita governada (gates §5 do memory-system).
- COG-RF4 Raciocínio: deliberação roteada por `task_class` (barato→escala com registro); padrões de workflow explícitos, nunca "agente livre".
- COG-RF5 Decisão: matriz de autonomia A0–A3 decide agir/propor/perguntar; exceção sempre tem dono humano.
- COG-RF6 Aprendizagem: feedback humano (aprovar/corrigir/rejeitar) vira evento `memory.*` e alimenta consolidação e baselines de eval.

**Não-funcionais:** COG-RNF1 latência de percepção <1min em canais de cliente; RNF2 custo por decisão registrado (p50/p95); RNF3 100% das decisões auditáveis (trace+evento); RNF4 degradação graciosa (fonte caiu → fallback declarado).
**Anti-requisitos:** raciocínio sem teto de custo; "memória infinita" (sem frescor/retenção); decisão sem trilha.
**Critérios de avaliação:** task success ≥ alvo do scorecard; evidence rate ≥90% em respostas factuais; % decisões dentro do budget; tempo de incorporação de um feedback (dias até refletir no comportamento).

---

## 2. SUBJETIVIDADE

**Definição operacional:** NÃO é consciência. É **perspectiva declarada**: preferências, estilo, políticas locais, prioridades e interpretações que variam por tenant/agente/pessoa — separadas explicitamente de fato e evidência. Implementa-se como **camada de claim types + perfis**.

**Taxonomia obrigatória de afirmação (`claim_type` na memória semântica):** `fato` (verificável, com fonte) · `evidência` (dado bruto citável) · `hipótese` (a validar, com critério) · `opinião` (perspectiva de alguém, com autor) · `política` (decisão normativa, com dono e vigência). *(Hoje o contrato tem `trust_level`, que mistura proveniência com tipo — INF: adicionar `claim_type` ortogonal.)*

**Impactos:** Produto — personalização real (tom da clínica, prioridades do dono) sem contaminar fatos; é o que faz "parecer da casa". UX — resposta exibe a natureza do que diz ("segundo a política X", "na minha leitura — hipótese"). Arquitetura — perfis de estilo/política por tenant versionados como memória procedimental; retrieval distingue claim_type. Governança — opinião nunca autopromove a fato; política tem dono e data; conflito de perspectivas → escalação.

**RFs:** SUB-RF1 todo MemoryItem novo declara claim_type; RF2 perfil de tenant (tom, prioridades, vocabulário, restrições) versionado e aplicado em todo output; RF3 retrieval permite exigir `claim_type=fato|política` para usos críticos (cobrança, saúde); RF4 divergência entre política local e padrão Napse gera evento e decisão humana; RF5 "interpretação" do agente é marcada e rastreável ao contexto que a gerou.
**RNFs:** mudança de perfil aplica em <1 dia sem retrain; perfis exportáveis (sem lock-in).
**Anti-requisitos:** simular emoção/consciência; "personalidade" sem dono; opinião sem autor; estilo que altera fato.
**Critérios:** 0 promoções opinião→fato sem gate (eval de contaminação); precisão de aplicação de política local ≥95% no scorecard; auditoria amostral mensal de claim_types corretos.

---

## 3. CRIATIVIDADE

**Definição operacional:** geração de **novidade útil sob restrição**, em dois modos separados: **divergente** (gerar variantes) e **convergente** (filtrar/promover por critério). Nunca em linha com produção factual.

**Impactos:** Produto — variantes de copy/oferta/playbook como serviço (Labs); melhoria contínua de templates. UX — usuário pede "me dê 5 caminhos" e recebe variantes rotuladas como candidatas, com critério de escolha. Arquitetura — os padrões `generate_and_filter` e `tournament` (já existem em `patterns.py` — FATO) são o motor; sandbox de memória (`scope=experiment`, trust=`generated_candidate`). Governança — variante vencedora só vira template/skill pelo pipeline de promoção com eval.

**RFs:** CRI-RF1 modo divergente roda em sandbox: escreve apenas memória experimental, nunca tenant/produção; RF2 todo experimento declara hipótese+métrica+prazo (kill criteria — vide VALIDATION do offers-lab); RF3 convergência por rubrica explícita (scorer) ou tournament, com registro dos perdedores; RF4 promoção: variante vencedora → template versionado → skill com eval — emite `memory.promoted`; RF5 fatos citados dentro de output criativo continuam exigindo evidência (separar "frase criativa" de "alegação factual").
**RNFs:** budget de experimentação isolado no model-routing (`task_class=creative_divergent`, teto próprio); experimento expirado é arquivado automaticamente.
**Anti-requisitos:** criatividade em fluxo de cobrança/saúde; A/B sem hipótese; variante promovida por gosto sem rubrica; conteúdo gerado contaminando memória semântica sem quarentena.
**Critérios:** taxa de promoção (variantes que viram template) — alvo inicial: hipótese; uplift medido da variante promovida vs baseline; 0 vazamentos de memória experimental para produção (check de scorecard).

---

## 4. Síntese — como os três se encaixam no NAF

Cognição é o **ciclo** (módulos do NAF). Subjetividade é a **camada de perspectiva** sobre a memória (claim types + perfis). Criatividade é o **modo de exploração governado** (sandbox + promoção). Os três já têm âncoras no código (context packs, trust levels, patterns divergentes) — o trabalho é nomear, completar `claim_type`/perfis/sandbox e amarrar nos scorecards.
