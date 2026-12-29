# Avaliação de ambiente — Strategy Assessment

Data: 2026-07-23  
Estado: diagnóstico para planejamento; não autoriza descarte ou reescrita

## 1. Conclusão executiva

A Napse está na etapa de **Strategy Assessment**, embora o workspace contenha
protótipos e produtos com maturidade técnica desigual. O código existente
comprova capacidades, revela regras e reduz incerteza, mas ainda não representa
uma baseline empresarial aprovada.

A hipótese de reconstruir NAF, MedCortex, CortexOS, ClinicCortex e outros ativos
do zero é plausível como cenário de transição, mas permanece uma **hipótese**.
Ela não altera o estado dos repositórios e não autoriza exclusão, movimentação,
migração ou criação imediata de um novo repositório.

O roadmap deve começar por negócio, regras, fronteiras e critérios de
reaproveitamento. Stack, árvore final e migração vêm depois do gate de Strategy.

## 2. Evidências observadas

| Evidência | Estado observado | Leitura para Strategy |
|---|---|---|
| Raiz agregadora | Sem Git próprio | Falta decidir a unidade canônica de versionamento |
| Registry | 7 ativos registrados | Há portfólio, mas não uma taxonomia de produtos aprovada |
| NAF | CLI, API, web e catálogo único funcionais | Protótipo técnico valioso; não prova que toda a arquitetura deve ser preservada |
| Agente de Inventário | Determinístico e executável | Pode apoiar a análise de salvamento e transição |
| Assistente Local | Provedor/modelo selecionáveis | Boa fronteira a preservar conceitualmente |
| Napse Agents | Worktree quebrado e cópia divergente | Evidência de ausência de fonte técnica inequívoca |
| ClinicCortex | Legado congelado com alterações locais relevantes | Fonte potencial de regras e testes, não baseline automática |
| MedCortex | Pausado para auditoria | Candidato a reconstrução após extração de domínio |
| CortexOS físico | Experimento arquivado | Não deve definir o CortexOS conceitual |
| Documentação | 288 documentos no inventário | Alto valor informacional, com risco de contradição |
| Sensíveis | 25 caminhos detectados por nome | Exigem política antes de qualquer migração |
| Dependências e builds | 11 diretórios de dependências e 8 artefatos | Não devem ser confundidos com fonte reutilizável |

Fonte quantitativa: `.napse/outputs/inventory-agent-2026-07-23.json`.

## 3. Estado da estrutura do NAF

### Responsabilidades já visíveis

- `apps/`: API, MCP, web e worker;
- `packages/`: core, CLI, connectors, shared e Napse Core;
- `agents/`: inventário, assistente local e conhecimento;
- `docs/`: ADR, arquitetura, prompts, runbooks e skills;
- `tests/`: unit, integration, contract, e2e e evals;
- `infra/`: CI, compose, deploy, Docker e migrations;
- `scripts/`: execução do inventário;
- `.napse/`: contexto, decisões, evals, locks, memory, missions, policies e
  tasks.

### Responsabilidades ausentes ou não canônicas

- não há `specs/` canônico;
- não há `.agents/` dentro do NAF; a pasta da raiz está vazia;
- não há `.specify/`;
- não há `database/` como fronteira explícita;
- não há `observability/` como fronteira de repositório;
- `evals/` existe dentro de `tests/`, não como domínio próprio;
- o runtime de agentes está distribuído entre core, apps e manifestos;
- a separação entre agentes do produto e coding agents não está formalizada.

Ausência de pasta não significa ausência de capacidade. A decisão deve avaliar a
fronteira e o contrato, não apenas o nome físico.

## 4. Ajuste do conceito de harness

Harness é a fronteira que transforma modelo ou código determinístico em uma
capacidade operacional governada. Pode ser distribuído por:

- agentes;
- grafos ou máquinas de estado;
- middleware;
- ferramentas;
- skills;
- prompts;
- contexto;
- memória;
- estado;
- políticas;
- provedores;
- integrações;
- sandbox;
- runtime.

Criar uma pasta `harness/` é opcional. A estrutura deve tornar responsabilidades
e controles verificáveis, não reproduzir o nome de um framework externo.

## 5. Conflitos que a Strategy precisa resolver

1. **Fonte de verdade:** documentos históricos priorizam Notion/Linear; decisões
   locais recentes tratam `.napse/` como fonte operacional. É necessário definir
   autoridade por tipo de informação e reconciliação.
2. **Unidade de repositório:** raiz agregadora, monorepo NAF e produtos separados
   coexistem sem decisão final.
3. **Nomenclatura:** NAF, Napse Core, NOF, CortexOS conceitual e pastas históricas
   ainda se sobrepõem.
4. **Agentes:** agentes de produto e agentes que desenvolvem o produto ainda não
   possuem fronteira formal.
5. **Política de modelos:** o provedor precisa ser selecionável; políticas podem
   definir preferência e limites, mas não acoplar o domínio a LM Studio, Ollama
   ou outro fornecedor.
6. **Roadmaps anteriores:** fixam LangGraph, GraphRAG, bancos vetoriais e
   meta-agentes antes da baseline de negócio.
7. **Web:** já existe como control plane de leitura; execução supervisionada
   ainda não possui contrato aprovado.

## 6. Hipótese greenfield com reaproveitamento seletivo

O cenário usado para planejamento é:

> Uma nova baseline poderá ser construída do zero, enquanto os repositórios
> atuais funcionam como fontes de evidência, regras, contratos, testes,
> decisões e componentes candidatos a reaproveitamento.

Esse cenário exige uma matriz por ativo e componente:

| Classe | Significado |
|---|---|
| Preservar como evidência | Mantido para consulta e rastreabilidade |
| Extrair regra | Regra de negócio precisa ser formalizada antes de reescrever |
| Reaproveitar contrato | Interface ou schema pode ser portado após validação |
| Reaproveitar teste | Teste representa comportamento ainda desejado |
| Reaproveitar componente | Código isolado atende arquitetura e qualidade alvo |
| Reescrever | Comportamento permanece, implementação será substituída |
| Arquivar | Sem uso ativo, mas com valor histórico |
| Candidato a descarte | Sem valor confirmado; depende de decisão humana |

Nada recebe “descartar” antes de:

1. inventário e hash;
2. extração de regras;
3. avaliação de segurança, licença e dependências;
4. identificação de contratos e testes;
5. decisão humana registrada;
6. política de retenção e recuperação.

## 7. Recomendação

Adotar o cenário greenfield com reaproveitamento seletivo como **hipótese
preferencial de planejamento**, sem promover a hipótese a decisão.

O gate de Strategy deve responder:

- quais problemas e produtos a Napse realmente manterá;
- quais regras de negócio são invariantes;
- qual será a primeira cadeia de valor automatizada;
- qual é a unidade canônica de repositório;
- quais capacidades do NAF atual serão preservadas;
- quando uma vertical merece reescrita;
- quais critérios autorizam arquivamento ou descarte.

Até esse gate, não iniciar reconstrução de MedCortex, ClinicCortex, CortexOS ou
demais produtos.
