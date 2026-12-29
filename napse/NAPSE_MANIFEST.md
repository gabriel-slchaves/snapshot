# NAPSE_MANIFEST.md

## 1. O que é a Napse agora

A Napse é uma operação AI-first em construção. Seu objetivo imediato é criar uma fonte da verdade própria, auditável e versionável, capaz de transformar documentos, código, decisões e outros ativos em trabalho executável.

Neste estágio, a Napse não é uma plataforma pronta. Ela é um conjunto de ativos existentes que precisa operar sob fronteiras claras, contratos mínimos e agentes internos rastreáveis. A prioridade é construir o sistema operacional da empresa de dentro para fora: registrar o que existe, decidir o que importa e converter decisões em execução verificável.

## 2. O que é Napse Core

Napse Core é a futura “casa do síndico” da operação: o núcleo que deverá centralizar projetos, tasks, decisões, eventos, execuções de agentes e ativos da Napse.

Hoje, Napse Core é uma responsabilidade arquitetural, não uma aplicação nem uma pasta existente nesta raiz. Ele só deve ganhar implementação depois que os padrões de uso estiverem comprovados localmente pelo manifesto, pelo registry e pela estrutura `.napse/`.

## 3. O que é NAF-SDK

NAF-SDK é o framework interno da Napse para criar, padronizar e executar agentes. Seu caminho inicial é funcionar como um wrapper disciplinado sobre LangGraph, mantendo contratos próprios para entradas, saídas, eventos, memória, avaliação e auditoria.

O ativo físico correspondente é `naf-sdk/`. Ele está ativo e é P0, mas a documentação de auditoria mostra que partes importantes ainda são contratuais, determinísticas ou incompletas. Nenhuma capacidade deve ser tratada como pronta sem evidência executável.

## 4. O que é Napse Agents

Napse Agents é o conjunto de agentes internos da empresa. Inicialmente, esses agentes serão headless e executados com LangGraph para inventariar ativos, planejar trabalho, revisar evidências e transformar findings em tasks.

A pasta `Napse Agents/` ainda não comprova esse papel de forma limpa: ela contém um possível worktree ou cópia do NAF-SDK e um sistema documental de conhecimento. Por isso, o conceito é P0, mas o conteúdo físico atual precisa de auditoria antes de ser considerado canônico.

## 5. O que é CortexOS

CortexOS é a camada conceitual e arquitetural de contratos, eventos, auditoria, identidade e padrões reutilizáveis entre verticais. Ele não deve competir com Napse Core, que governa a operação, nem com MedCortex, que é um produto vertical.

A pasta física `CortexOS/` não é o CortexOS conceitual vigente. Seu próprio arquivo `ARQUIVADO.md` a define como experimento arquivado de uma stack Docker com LangGraph, OpenClaw e OpenRouter. Ela permanece apenas como referência técnica e não deve receber desenvolvimento.

## 6. O que é MedCortex

MedCortex é uma vertical e produto da Napse para consultórios e pequenas clínicas, derivada de um fork e do reaproveitamento de ativos do ClinicCortex.

Embora contenha implementação substancial, ela fica congelada para auditoria durante a fundação operacional. No Dia 1, MedCortex não disputa prioridade com o manifesto, o registry, os contratos mínimos, os agentes headless e o EventLog.

## 7. Ativos existentes

| Ativo | Natureza atual | Classificação inicial | Prioridade | Evidência ou observação |
|---|---|---|---|---|
| `naf-sdk/` | Framework interno de agentes | ativo | P0 | Contratos, runtime LangGraph, memória, CLI e documentação; capacidades ainda incompletas conforme diagnóstico. |
| `Napse Agents/` | Área de agentes e conhecimento | precisa de auditoria | P0 | Contém `naf-sdk-web/` com marcador de worktree e `napse-knowledge-system/`; canonicidade não confirmada. |
| `MedCortex/` | Produto vertical | congelado / candidato a reaproveitamento | P1 | Fork do ClinicCortex com web, API e contratos; retomada depende de inventário e backlog limpo. |
| `ClinicCortex/` | Produto anterior | legado / congelado / candidato a reaproveitamento | P2 | Repositório Git próprio preservado; fonte de componentes e regras para MedCortex. |
| `CortexOS/` | Experimento técnico | arquivado | P2 | `ARQUIVADO.md` proíbe desenvolvimento e distingue a pasta do conceito CortexOS. |
| `Napse Lab/` | Laboratório de ofertas e posicionamento | congelado | P3 | Conteúdo estratégico, ofertas e landings; fora da fundação operacional. |
| `_archive/` | Arquivo histórico | arquivado | P3 | Somente leitura; inclui ClinicCortex v1, design e harness. |
| `diagnostico-naf-sdk.md` | Documentação de auditoria | ativo | P0 | Referência do estado técnico real do NAF-SDK. |
| `fluxos-naf-sdk.md` | Documentação de fluxos | ativo | P0 | Separa fluxos existentes, parciais, documentados e ausentes. |
| `medcortex-reaproveitamento-cliniccortex.md` | Plano de reaproveitamento | ativo | P1 | Referência para fronteiras entre ClinicCortex, MedCortex e CortexOS. |
| `relatorio-alteracoes.md` | Registro histórico de alterações | ativo | P1 | Evidência de decisões e trabalho anterior; ainda aponta para ferramentas externas. |
| `roadmap-60-dias.md` | Roadmap técnico anterior | ativo | P1 | Referência a reconciliar com a prioridade operacional dos próximos 30 dias. |
| `proximos-fluxos.html` | Artefato visual de planejamento | precisa de auditoria | P3 | Não é fonte canônica até ter origem, validade e relação com o roadmap confirmadas. |

## 8. Ativos congelados

- `MedCortex/`: congelado até inventário, auditoria de segurança e backlog limpo.
- `ClinicCortex/`: preservado como legado e fonte de reaproveitamento; não desenvolver em paralelo.
- `CortexOS/`: experimento arquivado; referência somente.
- `Napse Lab/`: congelado para evitar dispersão em oferta, marketing e UI.
- Integrações, módulos e superfícies já presentes nesses ativos não devem ser ampliados durante a fundação operacional.

## 9. Ativos descartáveis ou candidatos a descarte

Nada deve ser deletado no Dia 1. São candidatos para decisão após auditoria:

- possíveis duplicações entre `naf-sdk/` e `Napse Agents/naf-sdk-web/`;
- dependências instaladas e artefatos gerados, como `node_modules/`, `dist/`, `build/` e caches, quando puderem ser reproduzidos por manifests e lockfiles;
- a pasta física `CortexOS/`, que poderá ser movida para `_archive/` depois de confirmar referências e histórico;
- `proximos-fluxos.html`, caso seu conteúdo já esteja integralmente representado nas fontes Markdown canônicas;
- experimentos e protótipos sem owner, evidência de uso ou vínculo com uma prioridade vigente.

## 10. Prioridade dos próximos 30 dias

### P0

- Napse Manifest
- Registry
- Schemas do NAF-SDK
- Inventory Agent
- Planner Agent
- EventLog
- CLI mínima

### P1

- Auditoria de segurança
- Pipeline básico
- Oferta externa
- Primeiro diagnóstico vendido
- Napse Core v0

### P2

- Web UI
- Conector Notion/Jira
- Google Calendar
- MedCortex retomado com backlog limpo

### P3

- MCP Gateway
- Substituição completa das ferramentas externas
- Multiusuário
- Produto externo SaaS

## 11. Contratos mínimos

- **Project:** unidade de trabalho ou produto com identidade, status, prioridade, owner e relação com ativos.
- **Asset:** documento, código, repositório, dado, sistema ou artefato que possui origem, estado, localização e potencial de uso.
- **Task:** unidade executável de trabalho, derivada de uma decisão, com critério de pronto, responsável, estado e evidência de conclusão.
- **Decision:** escolha relevante registrada com contexto, motivo, consequências, status e data.
- **AgentRun:** execução rastreável de um agente, contendo agente, missão, input, output, eventos, duração, custo, status e artifacts.
- **EventLog:** registro append-only do que aconteceu, com tipo, tempo, ator, correlação, payload e proveniência.
- **Finding:** observação sustentada por evidência sobre um ativo, processo ou execução; não é automaticamente uma decisão.
- **Recommendation:** proposta de ação derivada de findings, com impacto, esforço, risco e evidências associados.
- **Mission:** objetivo delimitado entregue a um agente ou conjunto de agentes, com inputs, restrições, saídas e critérios de aceitação.

Os schemas formais desses contratos serão definidos depois do inventário inicial. No Dia 1, as definições são conceituais e não autorizam a criação de APIs, bancos ou integrações.

## 12. Como uma task nasce

O fluxo operacional é:

`ativo/documento/código → finding → decisão → task → execução → revisão`

1. Um ativo é inspecionado e produz um finding com evidência.
2. O finding é aceito, rejeitado ou convertido em recomendação.
3. Uma decisão registrada determina se haverá ação.
4. A decisão aprovada gera uma task com escopo e critério de pronto.
5. Uma pessoa ou agente executa a task e registra eventos e artifacts.
6. A revisão valida o resultado, registra divergências e encerra ou reabre a task.

Finding não vira task diretamente quando exige escolha arquitetural, prioridade ou autorização humana.

## 13. Como uma decisão é registrada

Toda decisão relevante deve gerar um arquivo Markdown em `.napse/decisions/`, numerado sequencialmente e contendo contexto, decisão, motivo, consequências e status.

Durante o bootstrap local, o arquivo versionável é o registro canônico. Futuramente, a mesma decisão deverá ser indexada no Napse Core sem perder o vínculo com o artifact original.

## 14. Como um agente roda

Um agente deve:

1. receber input estruturado e uma missão delimitada;
2. declarar contratos, policies, ferramentas e limites aplicáveis;
3. registrar o início, as etapas relevantes, bloqueios e o encerramento como eventos;
4. produzir output estruturado e artifacts versionáveis;
5. registrar evidências, custo, status e necessidade de revisão humana;
6. falhar de forma explícita quando não puder cumprir o contrato.

Execuções não rastreáveis, outputs apenas conversacionais e resultados sem proveniência não são considerados AgentRuns operacionais.

## 15. Critério para substituir ferramentas externas

Notion, Jira, Obsidian e Google Calendar só serão substituídos quando a Napse tiver, em uso real:

- fonte da verdade própria;
- CLI ou UI mínima;
- histórico de decisões;
- tasks operáveis;
- agent runs rastreáveis;
- rotina semanal estável.

Até lá, ferramentas externas podem continuar como apoio temporário, mas não devem ser a única localização de uma decisão ou artifact crítico.

## 16. Regra de não-overengineering

A Napse nasce headless e local. Primeiro devem existir contratos mínimos, arquivos auditáveis, CLI, eventos e agentes que resolvam fluxos internos reais.

Web UI, MCP remoto, multi-tenant, control plane distribuído e produto SaaS externo só entram quando o uso local revelar requisitos concretos e repetidos. Infraestrutura ou abstração sem um fluxo operacional comprovado deve ser adiada.
