# Relatório Dia 1 — Fundação Operacional

## Arquivos criados

- `NAPSE_MANIFEST.md`
- `napse.registry.json`
- `.napse/registry/.gitkeep`
- `.napse/runs/.gitkeep`
- `.napse/events/.gitkeep`
- `.napse/outputs/.gitkeep`
- `.napse/tasks/.gitkeep`
- `.napse/decisions/0001-fonte-da-verdade-local.md`
- `.napse/audits/day-01-foundation-report.md`

Também foram criados os diretórios `.napse/registry/`, `.napse/runs/`, `.napse/events/`, `.napse/outputs/`, `.napse/decisions/`, `.napse/tasks/` e `.napse/audits/`.

## Estrutura encontrada

### Pastas relevantes da raiz

- `ClinicCortex/`: repositório Git próprio e ativo legado preservado.
- `CortexOS/`: experimento técnico com declaração explícita de arquivamento.
- `MedCortex/`: fork do ClinicCortex com web, API, contratos e infraestrutura herdada.
- `naf-sdk/`: framework Python/LangGraph com contratos, memória, CLI, apps, testes e infraestrutura.
- `Napse Agents/`: contém `naf-sdk-web/` e `napse-knowledge-system/`; origem e canonicidade precisam de auditoria.
- `Napse Lab/`: laboratório de estratégia, ofertas e protótipos de landing pages.
- `_archive/`: ClinicCortex v1, design e harness arquivados.

### Arquivos relevantes da raiz

- `diagnostico-naf-sdk.md`
- `fluxos-naf-sdk.md`
- `medcortex-reaproveitamento-cliniccortex.md`
- `relatorio-alteracoes.md`
- `roadmap-60-dias.md`
- `proximos-fluxos.html`

A raiz agregadora `C:\Users\User\Desktop\napse` não possui diretório `.git`. Durante a inspeção foram encontrados Git próprio em `ClinicCortex/` e outro repositório aninhado sob `_archive/harness/chavess/`; `Napse Agents/naf-sdk-web/` contém um arquivo `.git` compatível com worktree ou referência externa e precisa de auditoria.

## Classificação inicial dos ativos

| Ativo | Tipo | Status inicial | Prioridade | Observação |
|---|---|---|---|---|
| `naf-sdk/` | Framework interno | ativo | P0 | Base do NAF-SDK; estado real documentado como parcialmente implementado. |
| `Napse Agents/` | Agentes internos e conhecimento | precisa de auditoria | P0 | Conceito prioritário, mas pasta física mistura possível worktree/cópia e documentos. |
| `MedCortex/` | Produto vertical | congelado / candidato a reaproveitamento | P1 | Produto substancial pausado até auditoria e backlog limpo. |
| `ClinicCortex/` | Produto legado | legado / congelado / candidato a reaproveitamento | P2 | Fonte preservada para o MedCortex; único ativo principal com Git próprio nesta raiz. |
| `CortexOS/` | Experimento técnico | arquivado | P2 | Não representa o conceito CortexOS vigente. |
| `Napse Lab/` | Laboratório | congelado | P3 | Estratégia e protótipos fora da prioridade do Dia 1. |
| `_archive/` | Arquivo histórico | arquivado | P3 | Somente leitura. |
| Markdown da raiz | Documentação operacional | ativo | P0–P1 | Evidência para o bootstrap; requer reconciliação futura de precedência. |
| `proximos-fluxos.html` | Artefato visual | precisa de auditoria | P3 | Origem, validade e possível duplicação ainda não confirmadas. |

## Riscos encontrados

- **Excesso de ativos paralelos:** há framework, produtos, experimento arquitetural, laboratório, arquivo histórico e possíveis cópias convivendo na mesma raiz.
- **Ausência anterior de fonte da verdade local única:** documentos diferentes descrevem hierarquias, roadmaps e estados distintos.
- **Raiz sem Git:** a nova fonte local ainda não tem versionamento no nível agregador; não é possível produzir um `git diff` nativo da raiz.
- **Dependência de ferramentas externas:** documentos existentes ainda apontam para Notion, Linear, Jira ou Confluence como fontes canônicas.
- **Falta de contratos operacionais formais:** Project, Asset, Task, Decision, AgentRun, EventLog, Finding, Recommendation e Mission ainda não têm schemas locais comuns.
- **Sobreposição de fronteiras:** CortexOS conceitual, pasta `CortexOS/`, antigo nome `cortexos-api`, Napse Core e NAF-SDK podem ser confundidos.
- **Possível duplicação:** `Napse Agents/naf-sdk-web/` se parece com o NAF-SDK e possui marcador de worktree; não foi validado como cópia, branch ou fonte canônica.
- **Superfície de segurança não auditada:** foram observados nomes de arquivos `.env`, dependências instaladas e artefatos de build. Seus conteúdos não foram inspecionados e nenhum secret scan foi executado no Dia 1.
- **Verticais substanciais fora da prioridade imediata:** MedCortex e ClinicCortex podem consumir capacidade antes de a fundação operacional existir.
- **Risco de overengineering:** o relatório de pesquisa recomenda uma plataforma ampla, mas essa arquitetura não deve ser iniciada antes de fluxos locais e agentes headless comprovarem necessidade.

## Dúvidas registradas para auditoria

- Qual é a relação exata entre `naf-sdk/` e `Napse Agents/naf-sdk-web/`?
- Quais documentos anteriores continuam vigentes e quais são apenas históricos?
- Onde o workspace agregador será versionado após o bootstrap?
- Quais componentes de ClinicCortex e MedCortex são fonte, fork ou duplicação gerada?
- Qual é o owner de cada ativo e qual evidência define seu estado?

## Próximas ações recomendadas

### Dia 2

1. **Auditar o workspace em profundidade:** mapear repositórios, worktrees, manifests, dependências, artifacts gerados, documentos canônicos e sinais de segurança sem alterar os ativos.
2. **Preencher melhor `napse.registry.json`:** adicionar IDs estáveis, owners, evidências, tecnologias, relações, localização de Git e estado confirmado após a auditoria.
3. **Definir schemas mínimos:** formalizar Project, Asset, Task, Decision, AgentRun, EventLog, Finding, Recommendation e Mission em formato machine-readable, sem criar API ou banco prematuramente.
4. **Criar `.napse/outputs/inventory-v0.md`:** registrar o inventário verificável, as duplicações, fronteiras, fontes e lacunas encontradas.
5. **Preparar o prompt do Inventory Agent:** definir input, output estruturado, eventos, artifacts, limites de leitura, tratamento de incerteza e critérios de aceitação.

Ao final do Dia 2, a Napse deve saber o que existe, onde está, qual é a fonte, qual é o estado, quem é o owner e quais dúvidas ainda impedem classificação definitiva.
