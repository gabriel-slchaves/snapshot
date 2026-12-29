# Inventário v0 — Workspace Napse

## 1. Resumo

O workspace é uma raiz agregadora sem Git que reúne sete ativos principais, documentação operacional e a estrutura local `.napse/`. Existem dois repositórios Git detectáveis, um worktree quebrado, produtos com dependências instaladas, artefatos compilados e arquivos de configuração potencialmente sensíveis.

O ativo mais próximo de framework central é `naf-sdk/`, mas esta cópia não contém metadados Git. `Napse Agents/naf-sdk-web/` deriva da mesma base, apresenta divergências e aponta para um destino de worktree inexistente. ClinicCortex e MedCortex formam outra relação de origem e fork, com diferenças já materializadas.

Este inventário descreve evidências; não promove nenhuma pasta a fonte canônica e não transforma achados em tarefas.

## 2. Ativos principais

| Ativo | Caminho | Tipo | Status | Prioridade | Evidências | Dúvidas |
|---|---|---|---|---|---|---|
| NAF-SDK | `naf-sdk/` | framework central | ativo | p0 | `README.md`, `pyproject.toml`, auditoria e mapa de fluxos | Origem Git e fronteira com Napse Agents não confirmadas. |
| Napse Agents | `Napse Agents/` | agentes internos e conhecimento | precisa de auditoria | p0 | marcador `.git`, `pyproject.toml`, `napse-knowledge-system/INVENTORY.md` | Destino canônico e futuro do worktree quebrado. |
| MedCortex | `MedCortex/` | produto vertical | pausado para auditoria | p1 | `README.md`, `package.json`, contratos e plano de reaproveitamento | Histórico Git ausente e módulos herdados pendentes de validação. |
| ClinicCortex | `ClinicCortex/` | ativo legado ou fonte | congelado, candidato a reaproveitamento | p2 | Git, `package.json`, MVP e ADRs | Responsável e destino das 107 alterações locais; linha de base do fork. |
| CortexOS físico | `CortexOS/` | experimento arquivado | arquivado, somente leitura | p2 | `ARQUIVADO.md`, `README.md`, manifest da API | Permanência na raiz ou movimentação futura para `_archive/`. |
| Napse Lab | `Napse Lab/` | área de experimentação | pausado | p3 | `README.md`, `STRATEGY.md`, `OPS-MAP.md` | Responsável, retenção e critérios de promoção. |
| Arquivo histórico | `_archive/` | arquivo histórico | somente leitura | p3 | ClinicCortex v1 e repositório Chavess | Política de retenção e descarte de artefatos reproduzíveis. |

O diretório vazio `.agents/` não foi classificado como projeto. Sua origem e função permanecem não confirmadas.

## 3. Repositórios e worktrees

- **Raiz:** `C:/Users/User/Desktop/napse`, sem Git. Não deve ser inicializada automaticamente.
- **ClinicCortex:** repositório Git, branch `homolog`, commit `10cfecf`, com 107 alterações locais: 45 modificados, 35 deletados e 27 não rastreados.
- **Chavess:** sub-repositório em `_archive/harness/chavess`, branch `main`, commit `955bd03`, estado limpo.
- **NAF-SDK:** a pasta `naf-sdk/` não possui `.git` nesta cópia.
- **MedCortex:** a pasta não possui `.git`, embora sua documentação declare origem por fork do ClinicCortex.
- **Worktree suspeito:** `Napse Agents/naf-sdk-web/.git` aponta para `C:/Users/Usuário/Desktop/naf sdk/.git/worktrees/naf-sdk-web`; o destino não existe neste ambiente.

Recomendação: decidir a estratégia de versionamento da operação e a cópia canônica do NAF-SDK antes de implementar qualquer agente.

## 4. Tecnologias detectadas

| Ativo | Tecnologias | Manifests | Testes | Infra | Observação |
|---|---|---|---|---|---|
| ClinicCortex | TypeScript, React, Vite, NestJS, LangGraph, PostgreSQL, Redis, BullMQ | `package.json`, lockfile, Dockerfile, Compose | scripts e testes de backend | GitHub Actions, Docker, Ansible, Terraform | Dependências e builds locais; Git fortemente modificado. |
| CortexOS | TypeScript, Express, LangGraph, MCP | package e lockfile npm, Dockerfile, Compose | `agent.test.ts` | Docker Compose | Experimento arquivado com `node_modules` e `dist`. |
| MedCortex | TypeScript, React, Vite, NestJS, contratos | package, lockfile, workspace, Dockerfile, Compose | API e contratos | GitHub Actions, Docker, Ansible, Terraform | Fork divergente sem Git local. |
| NAF-SDK | Python 3.12, uv, Pydantic, LangGraph, FastAPI, Next.js | pyprojects, `uv.lock`, package e lockfile web, Compose | unitários, integração, contrato; e2e/evals documentados | Docker, Alembic, CI | Caches e `.next`; sem Git nesta cópia. |
| Napse Agents | Mesma base Python/Next.js do NAF-SDK e documentação Markdown | manifests equivalentes ao NAF-SDK | estrutura de testes equivalente | workflows e infra equivalentes | Worktree e `.venv` quebrados; conteúdo divergente. |
| Napse Lab | HTML, CSS, JavaScript e Markdown | nenhum | nenhum | nenhuma | Protótipos estáticos. |
| `_archive` | TypeScript, React, Next.js, Vite, Vitest, MCP | manifests do ClinicCortex v1 e Chavess | testes do Chavess | Dockerfiles | Dependências instaladas e build dentro do arquivo histórico. |

Detalhes machine-readable estão em `.napse/registry/mapa-tecnologias.json`.

## 5. Duplicações suspeitas

### `naf-sdk/` e `Napse Agents/naf-sdk-web/`

- 302 caminhos em comum;
- 215 arquivos com conteúdo idêntico;
- 87 arquivos divergentes;
- 10 arquivos exclusivos em `naf-sdk/` e 2 exclusivos em `naf-sdk-web/`;
- confiança alta de duplicação com evolução divergente.

### ClinicCortex e MedCortex

- fork documentado;
- 92 caminhos diretamente comparáveis, dos quais 79 idênticos e 13 diferentes;
- `package.json` e `pnpm-lock.yaml` já divergem;
- diretórios de aplicação foram reorganizados, portanto a comparação por caminho subestima o reaproveitamento.

### CortexOS físico e CortexOS conceitual

Não é duplicação de arquivos, mas colisão semântica. `CortexOS/ARQUIVADO.md` declara que a pasta é um experimento encerrado; o conceito CortexOS continua sendo uma camada arquitetural futura.

## 6. Arquivos sensíveis ou riscos de segurança

Os conteúdos abaixo não foram abertos.

| Caminho | Tipo provável | Risco | Recomendação |
|---|---|---|---|
| `CortexOS/.env` | configuração local | alto | Auditar presença de credenciais antes de qualquer versionamento ou compartilhamento. |
| `naf-sdk/.env` | configuração local | alto | Executar varredura de segredos e rotacionar credenciais confirmadas. |
| `ClinicCortex/.env.production` | configuração de produção | alto | Tratar como potencialmente sensível e revisar fora de relatórios públicos. |
| `ClinicCortex/.env.local` | configuração local | alto | Verificar se está ignorado pelo Git e se contém apenas valores locais. |
| `ClinicCortex/.env.homolog` | configuração de homologação | alto | Auditar e migrar segredos confirmados para gerenciador apropriado. |
| `MedCortex/.env.production` | configuração herdada de produção | alto | Auditar referências herdadas antes de qualquer deploy. |
| `MedCortex/.env.local` | configuração local | alto | Verificar origem, validade e política de retenção. |
| `MedCortex/.env.homolog` | configuração de homologação | alto | Auditar referências herdadas antes de reutilização. |
| `naf-sdk/infra/compose/.env.example` | exemplo de configuração | baixo | Confirmar que contém apenas placeholders. |
| `naf-sdk/.mcp.json` | configuração de ferramenta externa | médio | Revisar endpoints e referências sensíveis em auditoria dedicada. |
| `Napse Agents/naf-sdk-web/.mcp.json` | configuração de ferramenta externa | médio | Comparar com a cópia canônica depois de decidir o destino do worktree. |

Nenhuma credencial exposta foi confirmada porque os arquivos não foram lidos. Portanto, nenhum risco crítico é declarado neste inventário.

## 7. Documentação canônica e documentação histórica

### Ativa na operação local

- `NAPSE_MANIFEST.md`
- `napse.registry.json`
- `.napse/decisions/0001-fonte-da-verdade-local.md`
- `.napse/decisions/0002-idioma-operacional-pt-br.md`
- mapas e schemas sob `.napse/`
- `diagnostico-naf-sdk.md` e `fluxos-naf-sdk.md` como evidência técnica datada

### A reconciliar

- `roadmap-60-dias.md`
- `relatorio-alteracoes.md`
- `medcortex-reaproveitamento-cliniccortex.md`
- `naf-sdk/README.md`, `.napse/context/*` e ADRs internos
- documentação do sistema de conhecimento em `Napse Agents/napse-knowledge-system/`

Esses documentos ainda podem apontar para Notion, Linear, Jira ou Confluence como fontes superiores, em conflito com a decisão local do Dia 1.

### Histórica ou congelada

- `CortexOS/ARQUIVADO.md` e restante da pasta CortexOS;
- conteúdo de `_archive/`;
- documentação ligada exclusivamente ao worktree quebrado, até decisão de canonicidade;
- materiais do Napse Lab, congelados para a fundação operacional.

### Precisa de responsável

- `proximos-fluxos.html`;
- as 107 alterações locais do ClinicCortex;
- documentação concorrente entre `naf-sdk/` e `Napse Agents/naf-sdk-web/`;
- critérios de retenção de `_archive/` e `.agents/`.

## 8. Decisões pendentes

1. Versionar a raiz atual ou criar um repositório separado `napse-ops`.
2. Definir a relação entre `naf-sdk/` e `Napse Agents/naf-sdk-web/`.
3. Confirmar se o MedCortex continua pausado e quais módulos herdados poderão ser retomados.
4. Confirmar o destino futuro da pasta física `CortexOS/`.
5. Definir a ferramenta temporária de tarefas sem devolver a ela o papel de fonte central.
6. Definir responsável e tratamento das alterações locais do ClinicCortex.

## 9. Recomendação para o Dia 3

O prompt e os contratos mínimos permitem preparar tecnicamente o Inventory Agent. Entretanto, sua implementação ainda não está liberada porque não existe uma localização canônica e versionada para o código.

O Dia 3 pode começar pela decisão humana sobre versionamento da operação e pela definição da cópia canônica do NAF-SDK. Depois dessas decisões, o agente poderá ser implementado em modo somente leitura, sem rede, sem seguir referências externas e sem criar tarefas automaticamente.
