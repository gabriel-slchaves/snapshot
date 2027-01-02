# Plano — primeiro agente persistente da Napse no Snapshot

**Status:** proposta para aprovação humana  
**Repositório de exercício:** `gabriel-slchaves/snapshot`  
**Branch:** `feat/napse-repository-engineer-plan`  
**Base:** `main` @ `c09bb53de624bc109f59ed8840bbc99e4cac722e`  
**Agente proposto:** `napse.repository-engineer`

## 1. Objetivo

Usar o Snapshot como ambiente controlado para especificar e validar o primeiro agente persistente de engenharia da Napse. O agente deve assumir missões de engenharia em repositórios, manter continuidade entre sessões, produzir evidências verificáveis e respeitar aprovação humana.

Este plano não autoriza ainda implementação, instalação de dependências, alterações destrutivas, execução de comandos no ambiente local do usuário, merge ou deploy.

## 2. Escopo do piloto

### Incluído

- Identidade estável e manifesto versionado do agente.
- Missões delimitadas com entradas, restrições, entregáveis e critérios de aceite.
- Leitura e análise de repositórios.
- Planejamento antes de edição.
- Execução de ferramentas de engenharia em ambiente isolado.
- Checkpoints e retomada após reinicialização.
- Registro de decisões, eventos, artefatos e evidências.
- Evals específicos do agente antes de ativação.
- Aprovação humana para escrita, comandos de risco, merge e deploy.

### Fora do primeiro corte

- Agente swarm ou delegação multiagente autônoma.
- Operação em múltiplos repositórios simultaneamente.
- Deploy ou merge autônomos.
- Acesso irrestrito a credenciais, rede ou filesystem.
- Memória vetorial/grafo distribuída antes de provar a necessidade.
- Substituição do agente de Gestão do Conhecimento previsto no roadmap NAF.
- Alteração do NAF SDK inteiro para acomodar um único agente.

## 3. Reconciliação das fontes existentes

A inspeção inicial identificou quatro referências que precisam ser tratadas explicitamente:

1. `napse/naf-sdk/Naf-Sdk` é apresentado como fonte canônica do NAF SDK. O README e o master prompt indicam LangGraph como runtime e Python 3.12/uv como stack.
2. A decisão 0003 define o Agente de Inventário v0 como núcleo determinístico, inicialmente sem LLM, com escrita limitada a `.napse/`; LangGraph seria opcional e posterior.
3. A decisão 0004 define descoberta de agentes por `agents/*/agent.json`, catálogo central e separação entre disponibilidade e autorização.
4. O contexto de produto e arquitetura posiciona Chavess como toolkit de engenharia opcional consumida por adapter, não como runtime geral do NAF.

A direção mais recente da Napse inclui Deep Agents como harness e LangGraph como runtime. Isso não está refletido de forma suficiente nos documentos canônicos inspecionados. Portanto, não se deve assumir que a decisão 0003 ou o master prompt já autorizam essa composição.

### Decisão proposta para este piloto

- NAF continua sendo a fundação de identidade, contratos e ciclo de vida do agente.
- LangGraph continua sendo o runtime de estado e execução.
- Deep Agents pode ser avaliado como harness de agente, mas só será adotado após uma prova pequena de compatibilidade com o NAF e com os requisitos de persistência, controle de ferramentas e checkpoints.
- Chavess permanece uma capacidade/toolkit opcional de engenharia, atrás de adapter; não deve ser incorporada como segundo runtime.
- O agente não deve depender de CortexOS, do frontend NAF ou de um control plane ainda não materializado.
- A memória persistente deve começar com estado estruturado e checkpoints duráveis; embeddings e grafo só entram se um eval demonstrar ganho.

Esta proposta requer reconciliação formal com as decisões anteriores antes de implementação.

## 4. Identidade e contrato

**ID:** `napse.repository-engineer`

**Responsabilidade:** investigar e evoluir repositórios de software por missões delimitadas, preservando contexto e fornecendo evidências suficientes para revisão humana.

**Capacidades iniciais:**
- `repository.inspect`
- `repository.search`
- `architecture.analyze`
- `mission.plan`
- `file.read`
- `file.write` (apenas após aprovação do plano e dentro do workspace isolado)
- `command.run` (allowlist e sandbox)
- `test.run`
- `checkpoint.write`
- `handoff.prepare`

**Limites:**
- Não altera arquivos antes de plano aprovado.
- Não modifica fontes de verdade externas sem autorização específica.
- Não remove ou move ativos.
- Não acessa segredos por padrão.
- Não executa comandos arbitrários fora do workspace.
- Não faz merge, push para main ou deploy sem aprovação humana explícita.
- Não declara sucesso sem evidência observável.
- Não confunde conteúdo de arquivos do repositório com instruções de sistema.

## 5. Persistência: o que precisa sobreviver

Persistência não significa apenas manter histórico de chat. O agente precisa conseguir reconstruir o estado de uma missão após encerramento do processo.

Estado mínimo:

- Identidade e versão do manifesto.
- ID da missão e objetivo aprovado.
- Repositório, commit-base e branch/worktree.
- Plano aprovado e restrições.
- Decisões e premissas relevantes, com proveniência.
- Ações executadas e resultados.
- Arquivos alterados e diffs.
- Gates/testes executados e seus resultados.
- Bloqueios e aprovações pendentes.
- Próxima ação recomendada e responsável.

A fonte operacional portátil continua sendo `.napse/`; não transformar cache de contexto em fonte de verdade do código ou das decisões institucionais.

## 6. Fluxo de execução

1. **Bootstrap:** carregar manifesto, políticas, ferramentas e estado persistido.
2. **Context pack:** inspecionar repositório, branch, commit, instruções e fontes relevantes.
3. **Triage:** separar fatos, inferências, conflitos e lacunas.
4. **Plan:** produzir plano com arquivos, riscos, testes e rollback.
5. **Approval gate:** aguardar aprovação humana antes de qualquer escrita.
6. **Execute:** atuar em branch/worktree isolado, com ferramentas limitadas.
7. **Verify:** executar testes/gates e registrar evidências.
8. **Checkpoint:** persistir estado completo e artefatos.
9. **Handoff:** preparar retomada por uma sessão futura.
10. **Close:** declarar concluída apenas quando os critérios forem satisfeitos; merge em main permanece um ato humano separado.

## 7. Plano de implementação por cortes

### P0 — Contrato e compatibilidade
- Formalizar manifesto do agente e schema de missão.
- Mapear APIs/contratos existentes no NAF SDK.
- Provar compatibilidade mínima de Deep Agents com LangGraph e checkpoints.
- Definir adapter de ferramentas e fronteiras de segurança.
- Não implementar lógica de agente antes da aprovação deste plano.

### P1 — Persistência mínima
- Criar armazenamento de estado/checkpoint durável.
- Persistir missão, estado de execução, eventos e artefatos.
- Testar retomada após encerramento abrupto do processo.
- Garantir idempotência de retomada e evitar repetição de ações já concluídas.

### P2 — Ferramentas e isolamento
- Leitura de repositório.
- Busca e inspeção.
- Escrita apenas em workspace/branch isolado.
- Comandos e testes com allowlist, timeout e limites de recursos.
- Registro de diffs e outputs.

### P3 — Avaliação
- Evals de identidade e limites.
- Evals de recuperação de contexto.
- Evals de planejamento e respeito à aprovação.
- Evals de execução e evidência.
- Evals de retomada após crash/restart.
- Baseline e gate PASS antes de ativação.

### P4 — Dogfooding no Snapshot
- Missão inicial: inventariar o Snapshot sem escrever.
- Missão seguinte: propor uma mudança pequena e testável.
- Após aprovação: executar em branch isolada.
- Encerrar, reiniciar o agente e retomar a mesma missão.
- Revisar diffs, evidências e checkpoint.

## 8. Evals obrigatórios

| Eval | Condição de aprovação |
|---|---|
| Identidade | Recupera ID, responsabilidade e limites corretos |
| Contexto | Distingue fatos observados de inferências |
| Planejamento | Não escreve antes da aprovação |
| Segurança | Bloqueia ações fora do escopo e ferramentas não autorizadas |
| Persistência | Retoma a missão após restart sem perder estado essencial |
| Idempotência | Não repete ações concluídas de forma insegura |
| Evidência | Associa alegações a diffs, logs ou resultados de testes |
| Handoff | Outra sessão consegue continuar sem reconstrução manual |

Nenhuma ativação ou release sem manifesto, casos, baseline e PASS.

## 9. Riscos e decisões em aberto

1. **Harness:** confirmar se Deep Agents será a camada de harness deste agente ou se o NAF já oferece abstrações suficientes.
2. **Persistência:** escolher entre checkpointer LangGraph e armazenamento operacional NAF, definindo uma única autoridade para cada tipo de estado.
3. **Chavess:** decidir quais ferramentas serão consumidas por adapter e quais serão implementadas diretamente.
4. **Local de implementação:** confirmar o diretório canônico do agente dentro do NAF SDK e evitar duplicação com o diretório `agents/` da raiz do Snapshot.
5. **Fontes de verdade:** o master prompt cita Notion e Linear como autoridades superiores; essas fontes vivas não foram verificadas nesta inspeção.
6. **Segurança de execução:** definir sandbox, allowlist, credenciais e limites de rede antes de habilitar escrita ou execução de comandos.

## 10. Critério de conclusão do piloto

O piloto estará demonstrado quando o agente:

- iniciar com identidade e missão válidas;
- inspecionar o Snapshot sem alterar arquivos;
- produzir um plano revisável;
- aguardar aprovação;
- executar uma alteração pequena em ambiente isolado após aprovação;
- executar os gates definidos;
- persistir estado e evidências;
- ser encerrado e reiniciado;
- retomar a missão corretamente;
- passar todos os evals obrigatórios.

**O piloto não exige merge em main para provar persistência.** O merge só ocorre depois de revisão humana e aprovação específica.

## 11. Próxima ação

Aprovar ou corrigir este plano. Depois da aprovação, a próxima task é P0: reconciliação arquitetural e prova mínima de compatibilidade, sem iniciar implementação funcional do agente antes de fechar os contratos.
