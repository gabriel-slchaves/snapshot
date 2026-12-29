# Inventory Agent v0 — Resultado da execução

## 1. Resumo

O Agente de Inventário observou 7 ativos, registrou 7 achados e propôs 7 recomendações.
A execução foi determinística, sem LLM e em modo somente leitura.

## 2. Escopo inspecionado

- Raiz: `C:\Users\User\Desktop\napse`
- Profundidade máxima: 5
- Pastas relevantes: 11
- Caminhos ignorados: 1009

## 3. Ativos observados

| Ativo | Caminho | Tipo | Status | Prioridade |
|---|---|---|---|---|
| naf-sdk | naf-sdk | framework_central | ativo | p0 |
| Napse Agents | Napse Agents | agentes_internos | congelado | p0 |
| MedCortex | MedCortex | produto_vertical | precisa_de_auditoria | p1 |
| ClinicCortex | ClinicCortex | ativo_legado_ou_fonte | candidato_a_reaproveitamento | p2 |
| CortexOS | CortexOS | experimento_arquivado | arquivado | p2 |
| Napse Lab | Napse Lab | area_de_experimentacao | congelado | p3 |
| _archive | _archive | arquivo_historico | arquivado | p3 |

## 4. Repositórios e worktrees

- Raiz com Git: false
- `ClinicCortex`: branch `homolog`, status `com_alteracoes_locais`.
- `_archive/harness/chavess`: branch `main`, status `limpo`.
- Worktree `Napse Agents/naf-sdk-web`: `referencia_quebrada`; destino não seguido.

## 5. Tecnologias e manifests

| Ativo | Tecnologias | Manifests detectados |
|---|---|---|
| ClinicCortex | TypeScript, React, Vite, NestJS, LangGraph, PostgreSQL, Redis, BullMQ, Docker, Ansible, Terraform, GitHub Actions | 4 |
| CortexOS | TypeScript, Express, LangGraph, MCP, Docker | 4 |
| MedCortex | TypeScript, React, Vite, NestJS, LangGraph, PostgreSQL, Redis, BullMQ, Docker, Ansible, Terraform, GitHub Actions | 6 |
| naf-sdk | Python 3.12, uv, Pydantic, LangGraph, FastAPI, PostgreSQL, Redis, Qdrant, Neo4j, Next.js, TypeScript, Docker, Alembic, pytest, Ruff, Pyright | 5 |
| Napse Agents | Python 3.12, uv, Pydantic, LangGraph, FastAPI, Next.js, TypeScript, documentação Markdown | 4 |
| Napse Lab | HTML, CSS, JavaScript, documentação Markdown | 0 |
| _archive | TypeScript, React, Next.js, Vite, Vitest, MCP, Docker | 4 |

## 6. Arquivos sensíveis detectados por nome

| Caminho | Tipo provável | Severidade | Recomendação |
|---|---|---|---|
| .napse/pytest-tmp-day04-rerun/test_nao_abre_nem_vaza_conteud0/workspace/.env.production | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| .napse/pytest-tmp-day04/test_nao_abre_nem_vaza_conteud0/workspace/.env.production | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| ClinicCortex/.env.homolog | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| ClinicCortex/.env.local | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| ClinicCortex/.env.production | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| ClinicCortex/infra/env-contracts/app.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| ClinicCortex/infra/env-contracts/cortexos-api.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| ClinicCortex/infra/env-contracts/vps-stack.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| ClinicCortex/infra/env-contracts/worker.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| ClinicCortex/infra/runbooks/secrets-rotation.md | segredo_ou_token_potencial | alto | Auditar o arquivo em ambiente seguro sem copiar seu conteúdo para relatórios. |
| ClinicCortex/src/lib/whatsappEmbeddedSignup.ts | chave_ou_certificado_potencial | alto | Tratar como credencial até revisão segura confirmar o contrário. |
| CortexOS/.env | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| MedCortex/.env.homolog | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| MedCortex/.env.local | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| MedCortex/.env.production | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| MedCortex/infra/env-contracts/app.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| MedCortex/infra/env-contracts/cortexos-api.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| MedCortex/infra/env-contracts/vps-stack.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| MedCortex/infra/env-contracts/worker.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| MedCortex/infra/runbooks/secrets-rotation.md | segredo_ou_token_potencial | alto | Auditar o arquivo em ambiente seguro sem copiar seu conteúdo para relatórios. |
| Napse Agents/naf-sdk-web/.mcp.json | configuracao_de_ferramenta_externa | medio | Revisar endpoints e referências sensíveis sem publicar valores. |
| naf-sdk/.env | configuracao_de_ambiente | alto | Auditar em fluxo seguro e rotacionar qualquer credencial confirmada. |
| naf-sdk/.mcp.json | configuracao_de_ferramenta_externa | medio | Revisar endpoints e referências sensíveis sem publicar valores. |
| naf-sdk/infra/compose/.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |
| naf-sdk/infra/deploy/hostinger.env.example | exemplo_de_configuracao | baixo | Confirmar que contém apenas placeholders antes de versionar. |

Nenhum conteúdo desses arquivos foi aberto ou copiado.

## 7. Dependências instaladas e artefatos compilados

- Dependências instaladas: ClinicCortex/node_modules, CortexOS/langgraph-api/node_modules, MedCortex/node_modules, MedCortex/packages/cortexos-contracts/node_modules, Napse Agents/naf-sdk-web/.venv, Napse Agents/naf-sdk-web/agents/web-scraper/.venv, _archive/harness/chavess/cli/node_modules, _archive/harness/chavess/node_modules, _archive/harness/chavess/server/node_modules, _archive/harness/chavess/ui/node_modules, naf-sdk/apps/web/node_modules
- Artefatos compilados: ClinicCortex/cortexos-api/dist, ClinicCortex/dist, CortexOS/langgraph-api/dist, MedCortex/apps/medcortex-api/dist, MedCortex/apps/medcortex-web/dist, MedCortex/packages/cortexos-contracts/dist, _archive/harness/chavess/ui/dist, naf-sdk/apps/web/.next
- Caches: .ruff_cache, Napse Agents/naf-sdk-web/.pytest_cache, Napse Agents/naf-sdk-web/.ruff_cache, Napse Agents/naf-sdk-web/agents/web-scraper/.pytest_cache, Napse Agents/naf-sdk-web/agents/web-scraper/__pycache__, Napse Agents/naf-sdk-web/infra/migrations/__pycache__, Napse Agents/naf-sdk-web/tests/contract/__pycache__, Napse Agents/naf-sdk-web/tests/integration/__pycache__, Napse Agents/naf-sdk-web/tests/unit/__pycache__, naf-sdk/.pytest_cache, naf-sdk/.ruff_cache, naf-sdk/tests/contract/__pycache__, naf-sdk/tests/integration/__pycache__, naf-sdk/tests/unit/__pycache__

## 8. Duplicações suspeitas

- naf-sdk, Napse Agents/naf-sdk-web: duplicacao_com_divergencia (confiança alta).
- ClinicCortex, MedCortex: fork_documentado_com_divergencia (confiança alta).
- CortexOS conceitual, CortexOS: colisao_semantica_de_nome (confiança alta).

## 9. Achados

| ID | Título | Severidade | Status | Evidências |
|---|---|---|---|---|
| achado-raiz-sem-git | Raiz operacional sem Git | alto | aberto | .napse/registry/mapa-repositorios.json |
| achado-worktree-quebrado | Worktree quebrado em Napse Agents | alto | aberto | Napse Agents/naf-sdk-web/.git, .napse/registry/mapa-repositorios.json |
| achado-duplicacao-naf-sdk | Duplicação divergente do NAF-SDK | alto | aberto | .napse/registry/mapa-repositorios.json |
| achado-arquivos-sensiveis | Arquivos potencialmente sensíveis não auditados | alto | aberto | .napse/pytest-tmp-day04-rerun/test_nao_abre_nem_vaza_conteud0/workspace/.env.production, .napse/pytest-tmp-day04/test_nao_abre_nem_vaza_conteud0/workspace/.env.production, ClinicCortex/.env.homolog, ClinicCortex/.env.local, ClinicCortex/.env.production, ClinicCortex/infra/runbooks/secrets-rotation.md, ClinicCortex/src/lib/whatsappEmbeddedSignup.ts, CortexOS/.env, MedCortex/.env.homolog, MedCortex/.env.local, MedCortex/.env.production, MedCortex/infra/runbooks/secrets-rotation.md, Napse Agents/naf-sdk-web/.mcp.json, naf-sdk/.env, naf-sdk/.mcp.json |
| achado-dependencias-e-artefatos | Dependências e artefatos compilados dentro dos ativos | medio | aberto | ClinicCortex/node_modules, CortexOS/langgraph-api/node_modules, MedCortex/node_modules, MedCortex/packages/cortexos-contracts/node_modules, Napse Agents/naf-sdk-web/.venv, Napse Agents/naf-sdk-web/agents/web-scraper/.venv, _archive/harness/chavess/cli/node_modules, _archive/harness/chavess/node_modules, _archive/harness/chavess/server/node_modules, _archive/harness/chavess/ui/node_modules, naf-sdk/apps/web/node_modules, ClinicCortex/cortexos-api/dist, ClinicCortex/dist, CortexOS/langgraph-api/dist, MedCortex/apps/medcortex-api/dist, MedCortex/apps/medcortex-web/dist, MedCortex/packages/cortexos-contracts/dist, _archive/harness/chavess/ui/dist, naf-sdk/apps/web/.next |
| achado-colisao-cortexos | Colisão semântica entre CortexOS físico e conceitual | medio | aberto | CortexOS/ARQUIVADO.md, NAPSE_MANIFEST.md |
| achado-cliniccortex-alterado | ClinicCortex possui alterações locais relevantes | alto | aberto | .napse/registry/mapa-repositorios.json |

## 10. Recomendações

| ID | Título | Prioridade | Esforço |
|---|---|---|---|
| recomendacao-raiz-sem-git | Definir estratégia de versionamento da operação | p0 | medio |
| recomendacao-worktree-quebrado | Preservar e decidir o destino do worktree | p1 | baixo |
| recomendacao-duplicacao-naf-sdk | Consolidar a fonte técnica canônica | p0 | medio |
| recomendacao-arquivos-sensiveis | Executar auditoria segura de segredos | p0 | medio |
| recomendacao-dependencias-e-artefatos | Definir política de artefatos reproduzíveis | p2 | medio |
| recomendacao-colisao-cortexos | Manter distinção explícita do CortexOS | p2 | baixo |
| recomendacao-cliniccortex-alterado | Atribuir responsável ao estado do ClinicCortex | p1 | alto |

## 11. Dúvidas e limitações

- A cópia local não possui metadados Git próprios; a estratégia de versionamento continua pendente.
- A cópia local não possui metadados Git próprios; não foi possível confirmar histórico e branch.
- Confirmar a linha de base exata utilizada no fork do MedCortex.
- Confirmar quais módulos herdados continuam válidos e quais permanecem congelados.
- Confirmar se a pasta deve permanecer na raiz ou ser movida para o arquivo histórico em decisão futura.
- Definir em decisão futura se naf-sdk-web será recuperado, arquivado ou removido após preservação de divergências relevantes.
- Definir o responsável e o destino das 107 alterações locais observadas na branch homolog.
- Definir política de retenção e quais dependências ou artefatos gerados podem ser descartados após aprovação humana.
- Definir responsável, política de retenção e critério para promover experimentos a ativos oficiais.
- Limitação: Validação interna cobre campos obrigatórios, propriedades adicionais, tipos básicos e enums; formatos JSON Schema exigem validação externa.

## 12. Sugestões de tarefas não criadas

### Definir estratégia de versionamento da operação

- Achado de origem: `achado-raiz-sem-git`
- Resultado esperado: Escolher entre versionar a raiz ou criar napse-ops antes de ampliar agentes.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Preservar e decidir o destino do worktree

- Achado de origem: `achado-worktree-quebrado`
- Resultado esperado: Manter congelado até comparar divergências e decidir recuperação ou arquivamento.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Consolidar a fonte técnica canônica

- Achado de origem: `achado-duplicacao-naf-sdk`
- Resultado esperado: Usar naf-sdk para mudanças novas e revisar divergências antes de descartar a cópia congelada.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Executar auditoria segura de segredos

- Achado de origem: `achado-arquivos-sensiveis`
- Resultado esperado: Revisar os arquivos fora dos relatórios e rotacionar credenciais confirmadas.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Definir política de artefatos reproduzíveis

- Achado de origem: `achado-dependencias-e-artefatos`
- Resultado esperado: Documentar o que pode ser regenerado e remover somente após decisão humana e versionamento seguro.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Manter distinção explícita do CortexOS

- Achado de origem: `achado-colisao-cortexos`
- Resultado esperado: Não desenvolver na pasta arquivada e decidir seu destino em momento versionado.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

### Atribuir responsável ao estado do ClinicCortex

- Achado de origem: `achado-cliniccortex-alterado`
- Resultado esperado: Revisar, preservar e decidir o destino das alterações antes de qualquer retomada.
- Decisão humana necessária: aprovar, priorizar e atribuir responsável.

## 13. Conclusão

O Agente de Inventário v0 concluiu a inspeção sem alterar produtos e sem criar tarefas.
Os achados permanecem abertos até revisão humana.
