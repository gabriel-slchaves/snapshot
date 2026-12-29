# Relatório Dia 2 — Auditoria do Workspace

## 1. Objetivo do Dia 2

Auditar profundamente o workspace da Napse sem alterar produtos, normalizar o registry para português-br, materializar os contratos mínimos, consolidar o inventário v0 e preparar o prompt do futuro Inventory Agent.

Nenhum agente, UI, integração, MCP, banco, API ou ambiente de execução foi implementado.

## 2. Arquivos criados ou alterados

### Alterado

- `napse.registry.json`: migração incompatível deliberada de chaves inglesas para português-br, permitida porque ainda não existem consumidores automatizados conhecidos.

### Criados

1. `.napse/decisions/0002-idioma-operacional-pt-br.md`
2. `.napse/registry/mapa-repositorios.json`
3. `.napse/registry/mapa-tecnologias.json`
4. `.napse/schemas/projeto.schema.json`
5. `.napse/schemas/ativo.schema.json`
6. `.napse/schemas/tarefa.schema.json`
7. `.napse/schemas/decisao.schema.json`
8. `.napse/schemas/execucao-agente.schema.json`
9. `.napse/schemas/registro-evento.schema.json`
10. `.napse/schemas/achado.schema.json`
11. `.napse/schemas/recomendacao.schema.json`
12. `.napse/schemas/missao.schema.json`
13. `.napse/outputs/inventory-v0.md`
14. `.napse/outputs/prompt-inventory-agent-v0.md`
15. `.napse/audits/day-02-workspace-audit-report.md`

Os arquivos `NAPSE_MANIFEST.md`, a Decisão 0001 e o relatório do Dia 1 foram preservados sem alteração.

## 3. Regra de português-br aplicada

### Normalizações realizadas

- Chaves e valores internos do registry foram convertidos para português-br.
- Os contratos usam Projeto, Ativo, Tarefa, Decisão, ExecuçãoAgente, RegistroEvento, Achado, Recomendação e Missão.
- Campos novos usam snake_case em português-br: `responsavel`, `artefatos`, `url_rastreamento`, `dados`, `entrada` e `saida`.
- Relatórios, mapas, mensagens operacionais e o prompt do agente foram escritos em português-br.

### Termos ingleses desnecessários encontrados no Dia 1

O manifesto e o relatório do Dia 1 contêm termos substituíveis como `tasks`, `registry`, `wrapper`, `findings`, `AgentRun`, `EventLog`, `Project`, `Asset`, `Decision`, `Recommendation`, `Mission`, `owner`, `artifacts`, `inputs`, `outputs` e `policies`.

Esses documentos não foram reescritos porque a raiz não possui Git e o pedido exige preservar o histórico. A Decisão 0002 complementa a Decisão 0001 e governa tudo que nasce ou é normalizado a partir do Dia 2.

### Exceções técnicas justificadas

- AI-first: expressão estratégica estabelecida.
- Git, branch e worktree: conceitos da ferramenta externa.
- JSON Schema e palavras reservadas como `$schema`, `$id`, `type`, `properties`, `required` e `format`: sintaxe obrigatória do padrão.
- CLI, UI, MCP, SaaS e headless: convenções técnicas explicadas em contexto.
- NAF-SDK, LangGraph, nomes de frameworks, fornecedores, APIs e pacotes: nomes próprios.
- `napse.registry.json`, `inventory-v0.md` e `prompt-inventory-agent-v0.md`: nomes preexistente ou exigidos pelo briefing.
- `status`: termo corrente em português técnico; seus valores foram normalizados.

## 4. Estado do registry

O registry foi normalizado para `organizacao`, `projetos`, `regras`, `excecoes_tecnicas` e `proximas_acoes`.

Os sete projetos foram preservados. Cada projeto agora possui `evidencias` e `duvidas`, com caminhos relativos e questões que não podem ser resolvidas apenas por inspeção.

Permanecem abertas a origem Git do `naf-sdk`, a canonicidade de `naf-sdk-web`, o histórico local do MedCortex, o responsável pelas alterações do ClinicCortex, o destino do CortexOS físico e a política de retenção do Napse Lab e `_archive`.

## 5. Topologia de repositórios

- A raiz `C:/Users/User/Desktop/napse` não possui Git.
- `ClinicCortex/` é repositório Git na branch `homolog`, commit `10cfecf`, com 107 alterações locais: 45 modificados, 35 deletados e 27 não rastreados.
- `_archive/harness/chavess/` é sub-repositório Git na branch `main`, commit `955bd03`, limpo.
- `Napse Agents/naf-sdk-web/` contém um marcador de worktree que aponta para destino externo inexistente; comandos Git falham.
- `naf-sdk/`, MedCortex, CortexOS, Napse Lab e o nível superior de `_archive/` não possuem Git próprio nesta cópia.
- `.agents/` está vazio, não tem função confirmada e não foi promovido a projeto.

O principal risco topológico é implementar trabalho novo em uma cópia não versionada ou divergente.

## 6. Tecnologias e manifests

- **ClinicCortex e MedCortex:** TypeScript, React, Vite, NestJS, LangGraph, PostgreSQL, Redis, BullMQ, Docker, Ansible, Terraform e GitHub Actions.
- **CortexOS físico:** TypeScript, Express, LangGraph, MCP e Docker; experimento arquivado.
- **NAF-SDK:** Python 3.12, uv, Pydantic, LangGraph, FastAPI, PostgreSQL, Redis, Qdrant, Neo4j, Next.js, Docker, Alembic, pytest, Ruff e Pyright.
- **Napse Agents:** cópia divergente da base NAF-SDK e sistema documental de conhecimento; worktree e ambiente virtual quebrados.
- **Napse Lab:** HTML, CSS, JavaScript e Markdown sem manifest ou processo de compilação.
- **Arquivo histórico:** ClinicCortex v1 e Chavess com Node.js, TypeScript, React, Next.js, Vite, Vitest, MCP e Docker.

Foram encontradas dependências instaladas e artefatos de compilação em ClinicCortex, CortexOS, MedCortex, NAF-SDK, Napse Agents e `_archive`.

## 7. Schemas criados

- `projeto.schema.json`: identidade, estado, prioridade, responsável, evidências e dúvidas de projetos.
- `ativo.schema.json`: classificação, origem, riscos e relações de ativos.
- `tarefa.schema.json`: unidade de trabalho com decisão de origem e critério de pronto.
- `decisao.schema.json`: contexto, decisão, motivo, consequências e estado.
- `execucao-agente.schema.json`: entrada, saída, eventos, artefatos, custo e duração de uma execução.
- `registro-evento.schema.json`: fato operacional com ator, origem, correlação, dados e severidade.
- `achado.schema.json`: observação verificável com evidências, impacto e estado.
- `recomendacao.schema.json`: proposta ligada a achados, com esforço, risco e prioridade.
- `missao.schema.json`: objetivo, entradas, restrições, saídas e critérios de aceite de um agente.

Todos usam JSON Schema 2020-12, identificadores URN, snake_case em português-br e propriedades adicionais bloqueadas no nível da entidade.

## 8. Riscos encontrados

### Crítico

Nenhum risco crítico foi confirmado. Arquivos sensíveis não foram abertos e nenhuma credencial exposta foi comprovada.

### Alto

- Oito arquivos `.env` não-exemplo podem conter credenciais ou referências de ambiente.
- ClinicCortex possui 107 alterações locais sem responsável confirmado, incluindo arquivos deletados e não rastreados.
- A raiz operacional e as cópias locais de NAF-SDK e MedCortex não possuem versionamento Git próprio.
- O worktree `Napse Agents/naf-sdk-web` está quebrado e contém 87 divergências em caminhos compartilhados com `naf-sdk/`.

### Médio

- Duplicações entre NAF-SDK e Napse Agents e entre ClinicCortex e MedCortex aumentam o risco de editar a fonte errada.
- Documentos concorrentes ainda apontam para fontes externas e hierarquias anteriores.
- Dependências instaladas, caches e artefatos compilados ocupam o workspace e confundem inventário com fonte.
- A pasta CortexOS arquivada colide semanticamente com o CortexOS conceitual.
- Arquivos `.mcp.json` ainda precisam de auditoria dedicada.

### Baixo

- Napse Lab não possui manifests ou testes, coerente com protótipos estáticos, mas sem responsável ou retenção.
- `.agents/` está vazio e sem função confirmada.
- O template `.env.example` precisa ser revisado para garantir que contém somente placeholders.

## 9. Dúvidas bloqueadoras

1. A raiz será versionada diretamente ou a operação ganhará um repositório `napse-ops`?
2. Qual diretório é a fonte canônica: `naf-sdk/` ou `Napse Agents/naf-sdk-web/`?
3. Em qual repositório versionado o Inventory Agent deve ser implementado?
4. Quem assume as 107 alterações locais do ClinicCortex e qual é a estratégia de preservação?

As decisões sobre retomada do MedCortex, destino do CortexOS físico e ferramenta temporária de tarefas são importantes, mas não impedem o desenho do Inventory Agent.

## 10. Conclusão

- **Podemos ir para o Dia 3?** Sim, mas o primeiro ato do Dia 3 deve ser resolver a estratégia de versionamento e a localização canônica do código.
- **O Inventory Agent pode ser criado?** O prompt e os contratos estão prontos; a implementação ainda não está liberada.
- **O que precisa ser corrigido antes?** Escolher a raiz versionada da operação e decidir a relação entre `naf-sdk/` e o worktree quebrado `Napse Agents/naf-sdk-web/`.

Nenhuma decisão irreversível foi tomada no Dia 2.
