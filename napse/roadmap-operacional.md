# Roadmap Operacional da Napse — Strategy-first

Versão: 0.1  
Data: 2026-07-23  
Etapa atual: Strategy Assessment  
Estado: proposta para aprovação humana

## 1. Premissas

1. A Napse é uma operação AI-first para uma equipe inicial de três pessoas.
2. O primeiro gargalo a resolver é a criação e a evolução de software.
3. O NOF governa o método; o NAF executa capacidades técnicas.
4. A empresa usa fases sequenciais e gates humanos.
5. Sprints e blocos de tempo são mecanismos de execução dentro de uma fase, não
   substitutos da estratégia.
6. Modelos locais são preferidos para tarefas não relacionadas a código, mas
   provedor e modelo permanecem selecionáveis.
7. Todo repositório atual pode ser reescrito ou reaproveitado; isso é uma
   hipótese de planejamento, não uma decisão de descarte.
8. Nenhum produto novo começa antes da baseline de Strategy.

## 2. Correção dos roadmaps anteriores

Roadmaps anteriores iniciavam Foundation fixando LangGraph, GraphRAG, banco
vetorial, meta-agentes e interfaces. Essas escolhas passam a ser hipóteses
técnicas avaliadas somente depois de:

- mapa de capacidades de negócio;
- catálogo de regras;
- fronteiras de produtos;
- casos de uso priorizados;
- cenários de transição;
- critérios de reaproveitamento;
- baseline de governança.

O código atual é tratado como protótipo e evidência.

## 3. Visão das etapas

```text
S0 Strategy Assessment         ← etapa atual
        ↓ Gate G0
S1 First Landing Zone
        ↓ Gate G1
S2 Additional Business Domains
        ↓ Gate G2
S3 Improve Readiness
        ↓ Gate G3
S4 Critical Governance
```

Cada gate pode aprovar, devolver para revisão ou encerrar a iniciativa.

## 4. S0 — Strategy Assessment

Objetivo: decidir o que construir, por quê, para quem e sob quais regras antes
de escolher a baseline técnica.

Timebox sugerido: dois ciclos semanais, com revisão humana no meio e no fim.

### S0.1 — Estado atual

Entregas:

- avaliação de ambiente;
- mapa de ativos e repositórios;
- mapa de documentos concorrentes;
- riscos e dependências;
- lista de capacidades já demonstradas;
- lista de cenários de transição.

Critério de saída: fatos separados de hipóteses e promessas.

### S0.2 — Estratégia de negócio e portfólio

Entregas:

- tese da Napse;
- segmentos e usuários;
- problemas prioritários;
- mapa de produtos e fronteiras;
- papel de NAF, NOF, Napse Core e CortexOS;
- condição para existir uma vertical;
- fora de escopo.

Critério de saída: cada nome representa uma responsabilidade única.

### S0.3 — Regras de negócio e domínio

Entregas:

- glossário canônico;
- entidades e relações;
- invariantes;
- políticas e permissões;
- eventos de negócio;
- jornadas e casos de uso;
- critérios de aceite;
- requisitos regulatórios e de dados.

ClinicCortex, MedCortex e demais ativos são fontes de extração. Código não se
torna regra apenas por existir.

Critério de saída: as regras podem ser compreendidas sem consultar a
implementação antiga.

### S0.4 — Matriz de disposição dos ativos

Para cada repositório, módulo, contrato, teste e documento, classificar:

- evidência;
- extrair regra;
- reaproveitar contrato;
- reaproveitar teste;
- reaproveitar componente;
- reescrever;
- arquivar;
- candidato a descarte.

Critério de saída: toda proposta de descarte possui evidência, retenção e decisão
pendente identificadas.

### S0.5 — Arquitetura-alvo e fronteira de repositório

Decidir:

- monorepo, multirepo ou modelo híbrido;
- novo repositório canônico ou evolução controlada do `naf-sdk`;
- fronteira entre apps, packages, runtime, products e operations;
- separação entre agentes do produto e coding agents;
- autoridade de Notion, Git, `.napse/` e tracker;
- padrões mínimos de contratos, testes, evals e observabilidade.

Critério de saída: diagrama de contexto, containers e dependências permitidas.

### S0.6 — Baseline do NOF

Formalizar:

- fases e gates;
- papéis humanos e agênticos;
- tipos de artefato;
- controle de mudança;
- matriz de autonomia;
- política de modelos;
- definição de harness;
- estrutura básica de projeto;
- Definition of Ready e Definition of Done.

Critério de saída: um projeto pode iniciar sem inventar seu método.

### Gate G0 — Aprovação da Strategy

Perguntas obrigatórias:

1. Qual cadeia de valor será automatizada primeiro?
2. Qual produto ou plataforma atende essa cadeia?
3. Quais regras são baseline?
4. Qual cenário de repositório foi aprovado?
5. Quais partes do código atual serão preservadas ou estudadas?
6. Quais riscos foram aceitos?
7. Quem aprova mudanças de escopo?

Sem respostas aprovadas, S1 não começa.

## 5. S1 — First Landing Zone

Objetivo: criar a menor base técnica capaz de entregar um caso de uso completo,
sem implementar antecipadamente toda a árvore alvo.

Caso de uso inicial recomendado:

```text
demanda aprovada
→ descoberta
→ regras e requisitos
→ arquitetura
→ plano
→ implementação supervisionada
→ testes e evals
→ evidências
→ gate humano
```

O NAF atual pode ser usado como spike para validar o catálogo único, CLI, API,
web e provedores plugáveis. A decisão de portá-lo ou reescrevê-lo pertence a G0.

Entregas mínimas:

- repositório canônico versionado;
- estrutura mínima aprovada;
- domínio e contratos do primeiro caso;
- scripts canônicos de setup, dev e verify;
- CI com lint, tipos, testes e contratos;
- EventLog e artefatos locais;
- um agente determinístico;
- um agente local supervisionado com eval;
- CLI e API reais;
- web somente quando consumir backend real;
- política de secrets e sandbox.

### Gate G1

- caso de uso entrega valor mensurável;
- instalação e verificação são reproduzíveis;
- não há catálogo ou contrato paralelo;
- eval pode reprovar;
- rollback é conhecido;
- nenhum produto legado foi apagado sem decisão.

## 6. S2 — Additional Business Domains

Objetivo: acrescentar domínios somente depois de a primeira landing zone provar
o método.

Sequência candidata:

1. Software Factory da Napse;
2. gestão de conhecimento e contexto;
3. requisitos e arquitetura;
4. planejamento supervisionado;
5. primeira vertical aprovada.

MedCortex só entra quando houver:

- tese e usuário aprovados;
- catálogo de regras clínicas;
- fronteira regulatória e de dados;
- decisão de reconstrução;
- isolamento entre holding e vertical;
- critérios de aceite independentes do ClinicCortex.

CortexOS não nasce como projeto separado. Capacidades tornam-se candidatas ao
CortexOS apenas após reutilização comprovada em mais de um contexto.

### Gate G2

- domínio possui owner;
- contratos e eventos são versionados;
- primeiro consumidor está registrado;
- dados e memória possuem fronteiras;
- valor e custo são medidos.

## 7. S3 — Improve Readiness

Objetivo: transformar capacidade comprovada em operação confiável.

Entregas:

- execução web supervisionada;
- observabilidade de runs, tools, modelos, custos e gates;
- datasets, graders e regressão de evals;
- sandbox real;
- autenticação e autorização;
- recuperação, retry e idempotência;
- runbooks e threat models;
- ambientes e deploy reproduzíveis;
- catálogo e discovery de capacidades;
- qualidade e linhagem dos dados.

### Gate G3

- incidentes podem ser investigados;
- permissões são impostas por código;
- custo possui limites;
- falhas não corrompem estado;
- autonomia está limitada por política.

## 8. S4 — Critical Governance

Objetivo: permitir escala sem perder controle.

Entregas:

- provisionamento automatizado;
- isolamento de tenants e verticais;
- governança forte de dados;
- políticas e exceções versionadas;
- auditoria e retenção;
- catálogo de produtos e capacidades;
- processo de self-service aprovado;
- scorecards de risco, qualidade, custo e valor;
- gestão formal do ciclo de vida de modelos e agentes.

## 9. Árvore básica como mapa de responsabilidades

A árvore abaixo é um alvo modular. Pastas são criadas quando uma
responsabilidade entra no escopo aprovado.

```text
repo/
├── apps/              # unidades executáveis
├── packages/          # domínio, contratos e bibliotecas
├── specs/             # comportamento pretendido e rastreabilidade
├── docs/              # explicação, decisões e operação
├── database/          # ciclo de vida de dados, quando necessário
├── tests/             # correção determinística transversal
├── evals/             # comportamento probabilístico
├── observability/     # telemetria versionada
├── infra/             # ambientes e implantação
├── scripts/           # comandos reproduzíveis
├── .agents/           # interface para coding agents
├── .specify/          # configuração do processo SDD, se adotado
├── .napse/            # plano de controle operacional local
└── AGENTS.md          # instruções hierárquicas para coding agents
```

Princípios:

- harness é fronteira arquitetural, não pasta obrigatória;
- agentes da Napse não são agentes que constroem a Napse;
- `tests/` e `evals/` respondem perguntas diferentes;
- prompts orientam; middleware, policies e sandbox garantem;
- providers são adapters e não entram no domínio;
- scripts oferecem um modo canônico de operar;
- árvore cresce por necessidade validada.

## 10. Próximas ações da etapa atual

1. Aprovar ou corrigir este roadmap.
2. Fechar a tese e o mapa de produtos.
3. Criar glossário e catálogo inicial de regras de negócio.
4. Produzir a matriz de disposição dos sete ativos.
5. Definir três cenários de unidade canônica de repositório.
6. Resolver a hierarquia entre Notion, Git, tracker e `.napse/`.
7. Definir o primeiro caso de uso completo da Software Factory.
8. Realizar Gate G0.

## 11. Decisões explicitamente não tomadas

- não foi decidido descartar nenhum repositório;
- não foi decidido reescrever nenhum produto;
- não foi decidido criar um novo monorepo;
- não foi decidido adotar LangGraph;
- não foi decidido adotar GraphRAG ou banco vetorial;
- não foi decidido iniciar MedCortex;
- não foi decidido extrair CortexOS;
- não foi decidido permitir autonomia agêntica.
