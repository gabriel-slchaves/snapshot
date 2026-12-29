from pathlib import Path
from textwrap import dedent

output_path = Path("/mnt/data/RFC-0004-semantic-lakehouse-smartgraph-ollama-codex.md")

content = dedent(r'''
# RFC-0004 — Semantic Lakehouse, SmartGraph e Query Engine local do NAF

| Campo | Valor |
|---|---|
| **Status** | Proposta para implementação |
| **Data** | 20 de julho de 2026 |
| **Idioma** | Português do Brasil |
| **Escopo técnico** | NAF-SDK, NAF Memory, ingestão documental, SmartGraph, Query Engine, agente local e ambiente de desenvolvimento |
| **Repositório canônico** | `naf-sdk/` |
| **Estado operacional local** | `.napse/` |
| **Runtime de IA inicial** | Ollama local, com modelos ainda não declarados |
| **Agente de implementação** | Codex CLI executado em container Docker dedicado |
| **Autoridade de aprovação** | Humano responsável pela Napse |
| **Classificação** | Arquitetura e plano de implementação |
| **RFCs/decisões relacionadas** | Decisão 0003 — fonte canônica do NAF-SDK e Inventory Agent; especificação de arquitetura interna da Napse; diagnóstico e mapa de fluxos do NAF-SDK |

---

## 0. Resumo executivo

Esta RFC especifica a implementação de um **Semantic Lakehouse local-first**, acoplado a um **grafo de conhecimento computacional**, a um **Query Engine híbrido** e a um **agente de consulta executado por modelo local via Ollama**.

O sistema será capaz de ingerir, normalizar, versionar, relacionar, consultar e inferir conhecimento sobre quatro classes iniciais de dados:

1. históricos locais de pesquisa e navegação;
2. transcrições e metadados de vídeos do YouTube;
3. artigos e páginas da web explicitamente selecionados;
4. PDFs e documentos locais.

A arquitetura separa de forma estrita:

- **evidência canônica**, armazenada em arquivos imutáveis e tabelas Parquet;
- **catálogo e consultas analíticas**, executados por DuckDB;
- **índice vetorial derivado**, armazenado em Qdrant;
- **índice lexical derivado**, construído com DuckDB FTS/BM25;
- **grafo canônico**, armazenado como tabelas de nós e arestas;
- **grafo computacional**, materializado sob demanda em NetworkX;
- **inferências de IA**, armazenadas em quarentena até satisfazerem regras de evidência;
- **context packs**, entregues ao agente como contexto governado;
- **execução de workflows**, orquestrada por LangGraph;
- **implementação do software**, realizada pelo Codex dentro de um container Docker restrito ao workspace.

A decisão principal desta RFC é:

> **Parquet será a fonte canônica do corpus; DuckDB será o catálogo e motor analítico local; Qdrant será um índice vetorial reconstruível; o grafo será persistido como tabelas e processado matematicamente; Ollama será o provider local de IA; LangGraph será o runtime de workflows, não o banco de memória; Codex será apenas o agente de build, isolado do runtime do produto.**

Esta RFC não declara quais modelos serão usados pelo Ollama. Ela define os **slots de modelo, contratos de capacidade, testes de compatibilidade e gates de seleção**. Nenhum nome de modelo deve ser hardcoded no código.

---

## 1. Contexto e baseline real

### 1.1 Situação do NAF-SDK

O NAF-SDK já possui uma base contract-first, componentes de memória, padrões determinísticos de LangGraph, CLI, API e adapters. Entretanto, o estado atual possui lacunas que esta RFC deve corrigir sem ampliar a fachada do sistema:

- a memória já possui interfaces e busca híbrida, mas os embeddings padrão ainda podem ser determinísticos e não semânticos;
- o context pack existe conceitualmente e parcialmente em código, mas ainda não é consumido por um agente local real;
- os padrões LangGraph existem, porém não há um workflow completo de ingestão, inferência e consulta;
- o control plane possui superfícies que historicamente foram alimentadas por fixtures;
- não existe um provider local de LLM consolidado;
- não existe um workflow runner de produção;
- não existe um Query Engine que combine de forma explícita BM25, vetores, expansão em grafo, Personalized PageRank, confiança, recência e diversidade;
- o uso precoce de múltiplos bancos especializados aumentou a complexidade antes de existir um caso de uso validado;
- o sistema precisa continuar headless e auditável antes de receber novas interfaces gráficas.

### 1.2 Decisões anteriores preservadas

Esta RFC preserva as seguintes decisões:

1. `naf-sdk/` é a fonte técnica canônica.
2. `.napse/` é a fonte operacional local para runs, eventos, outputs, auditorias, decisões e caches.
3. `Napse Agents/naf-sdk-web/` permanece congelado e não deve ser usado como base de implementação.
4. componentes determinísticos devem ser estabilizados antes de serem envolvidos por LangGraph.
5. recomendações de agentes não se tornam tarefas, regras ou decisões automaticamente.
6. memória é evidência; não é verdade.
7. NOF e NAF permanecem sistemas distintos.
8. frontend, scheduler amplo, novos canais e novos conectores não são pré-condições para este projeto.
9. Neo4j não será necessário no MVP deste subsistema.
10. cada artefato derivado precisa ser reconstruível a partir da fonte canônica.
11. documentos e regras pessoais não atravessam automaticamente a fronteira pessoal → holding → vertical/cliente.
12. todo o conteúdo técnico novo deve ser escrito em português do Brasil, exceto nomes de código e termos padronizados.

### 1.3 Delimitação em relação ao PostgreSQL já existente

Esta RFC não elimina o PostgreSQL do NAF como um todo.

A divisão será:

| Tipo de dado | Fonte canônica |
|---|---|
| arquivos brutos, documentos normalizados, chunks, entidades, claims e relações do corpus local | Parquet |
| catálogo analítico local e views | DuckDB |
| embeddings e busca vetorial | Qdrant, derivado |
| índice lexical | DuckDB FTS, derivado |
| nós, arestas, comunidades e scores do SmartGraph | Parquet/DuckDB |
| runs locais deste subsistema durante o MVP | DuckDB + `.napse/events/*.jsonl` |
| workspaces, autenticação, approvals e ledger operacional multi-tenant futuro | PostgreSQL |
| telemetria exportável | eventos estruturados; backend ainda substituível |

Portanto, **Parquet é canônico para o corpus**, enquanto **PostgreSQL poderá continuar canônico para o control plane transacional** quando o NAF evoluir para operação multiusuário e multi-tenant.

---

## 2. Problema

A Napse possui e continuará produzindo grandes quantidades de informação fragmentada:

- pesquisas realizadas em diferentes momentos;
- páginas visitadas;
- sequências de investigação;
- vídeos assistidos;
- transcrições;
- artigos;
- PDFs;
- documentação técnica;
- hipóteses;
- decisões;
- comparações;
- conceitos recorrentes;
- contradições;
- oportunidades;
- padrões de interesse.

Sem uma arquitetura própria, esses dados ficam distribuídos em:

- histórico do navegador;
- favoritos;
- chats;
- pastas;
- anotações;
- documentos;
- serviços externos;
- memória humana;
- índices vetoriais sem governança.

Uma busca vetorial simples não resolve o problema porque:

1. similaridade textual não representa dependência, causalidade, evidência ou contradição;
2. embeddings não distinguem automaticamente fontes confiáveis de conteúdos especulativos;
3. chunks semanticamente próximos podem pertencer a contextos, momentos ou escopos incompatíveis;
4. o resultado mais semelhante nem sempre é o mais relevante para a missão;
5. perguntas globais exigem síntese entre múltiplas comunidades de conhecimento;
6. uma resposta de LLM pode condensar informação sem preservar sua proveniência;
7. relações geradas por IA podem ser falsas ou excessivamente abstratas;
8. o histórico de pesquisa possui valor temporal e comportamental que se perde em uma coleção vetorial plana;
9. índices vetoriais não devem se tornar fontes de verdade;
10. o NAF precisa reutilizar o mesmo núcleo em diferentes verticais sem misturar memória bruta entre fronteiras.

O problema de engenharia é, portanto:

> Construir uma memória semântica local, governada e matematicamente consultável, capaz de transformar fontes heterogêneas em evidências estruturadas, grafo, rankings e context packs, preservando idempotência, proveniência, reversibilidade e controle humano.

---

## 3. Objetivos

### 3.1 Objetivos funcionais

O sistema deve:

- ingerir fontes locais e URLs explicitamente fornecidas;
- preservar o conteúdo bruto;
- calcular hashes e detectar duplicações;
- normalizar conteúdos em um contrato comum;
- segmentar conteúdo preservando páginas, títulos, timestamps e ordem;
- gerar embeddings localmente via Ollama;
- extrair entidades, claims, tópicos e relações via Ollama;
- obrigar cada claim e relação a apontar para evidências;
- criar e atualizar um grafo versionado;
- detectar comunidades;
- calcular centralidade, relevância personalizada, novidade e recência;
- pesquisar por semântica e por palavras-chave;
- expandir uma consulta por meio do grafo;
- construir context packs com citações locais;
- gerar respostas usando um modelo local;
- declarar incerteza quando não houver evidência suficiente;
- funcionar em modo degradado sem LLM;
- permitir reconstrução completa dos índices derivados;
- produzir eventos e métricas por etapa;
- ser implementável em incrementos pequenos pelo Codex;
- rodar integralmente em Docker Compose;
- oferecer CLI e API headless antes de qualquer nova UI.

### 3.2 Objetivos de arquitetura

O sistema deve manter:

- baixo acoplamento com modelos específicos;
- baixo acoplamento com bancos específicos;
- separação entre armazenamento canônico e índices;
- contratos Pydantic fechados;
- schemas versionados;
- idempotência;
- operações reentrantes;
- comportamento determinístico onde a IA não é necessária;
- outputs estruturados onde a IA é necessária;
- rastreabilidade por `run_id`, `step_run_id`, `prompt_version` e `model_id`;
- possibilidade de execução em CPU;
- aceleração opcional por GPU;
- segurança local por padrão;
- ausência de egress de dados pelo runtime do produto.

### 3.3 Objetivo de negócio

O resultado deve se tornar o núcleo inicial de um componente reutilizável da Napse, associado conceitualmente a **MemoryCortex/ContextCortex**, mas implementado dentro do `naf-sdk/` enquanto ainda não houver evidência suficiente para extrair um produto ou repositório separado.

O primeiro dogfooding será o conhecimento da própria Napse. O primeiro produto externo não faz parte desta RFC.

---

## 4. Não objetivos

Não fazem parte do MVP:

- escolher o modelo de chat do Ollama;
- escolher o modelo de embeddings do Ollama;
- treinar ou fazer fine-tuning de modelos;
- construir uma plataforma SaaS;
- criar billing;
- expor dados pela internet;
- construir um crawler amplo;
- contornar paywalls, autenticação ou mecanismos antibot;
- baixar bibliotecas inteiras de vídeos;
- criar uma UI visual de grafo;
- adotar Neo4j;
- adotar Kubernetes;
- criar um broker distribuído;
- construir autonomia para ações externas;
- permitir que o agente altere fontes ou decisões;
- sincronizar automaticamente Notion, Linear, Drive ou outros conectores;
- substituir o Inventory Agent;
- reativar o worktree congelado;
- migrar todo o NAF Memory existente de uma vez;
- prometer multi-tenancy antes de existirem autenticação, RLS total e testes de isolamento;
- executar o Codex com acesso irrestrito ao host;
- montar o socket Docker dentro do container do Codex;
- persistir raciocínio privado do modelo;
- promover respostas do modelo diretamente para memória validada.

---

## 5. Terminologia

| Termo | Definição |
|---|---|
| **Source** | Origem lógica, como URL, arquivo, vídeo, banco local do navegador ou exportação. |
| **Artifact** | Conteúdo bruto capturado e armazenado de forma imutável. |
| **Document** | Unidade normalizada de conteúdo, independente do formato original. |
| **DocumentVersion** | Versão específica de um documento associada a um hash. |
| **Block** | Elemento estrutural do documento, como parágrafo, título, tabela ou trecho temporal. |
| **Chunk** | Segmento recuperável, criado a partir de um ou mais blocos. |
| **Entity** | Objeto nomeado ou conceito identificado no conteúdo. |
| **Claim** | Afirmação verificável ou hipótese extraída de uma evidência. |
| **Relation** | Relação tipada entre nós, sempre vinculada a evidências. |
| **Node** | Registro canônico de uma entidade do grafo. |
| **Edge** | Registro canônico de uma relação do grafo. |
| **Community** | Grupo de nós com conectividade interna relevante. |
| **GraphSnapshot** | Versão imutável do conjunto de nós, arestas, comunidades e parâmetros. |
| **Inference** | Resultado produzido por modelo de IA sobre evidências. |
| **EvidenceSpan** | Local exato de suporte: caracteres, página, timestamp ou bloco. |
| **ContextPack** | Contexto governado entregue a um agente ou workflow. |
| **QueryRun** | Execução completa do Query Engine. |
| **ProcessingRun** | Execução de uma pipeline de ingestão, transformação ou indexação. |
| **Workflow** | Grafo de execução com estado, transições, retries e gates. |
| **Pipeline** | Sequência de transformações de dados. |
| **Promotion** | Mudança controlada de um item de quarentena para estado validado. |
| **Scope** | Fronteira lógica: pessoal, holding, vertical, tenant ou projeto. |
| **Trust** | Avaliação da procedência da fonte, não da veracidade final da afirmação. |
| **Confidence** | Confiança calculada sobre uma inferência específica. |
| **Freshness** | Validade temporal estimada do conteúdo ou decisão. |
| **Build Agent** | Codex, usado para implementar o código. |
| **Product Agent** | Agente do NAF, executado localmente via Ollama. |

---

## 6. Princípios e invariantes

### 6.1 Fonte canônica e índices derivados

1. Bronze e Silver são canônicos.
2. Qdrant é derivado.
3. FTS é derivado.
4. comunidades são derivadas.
5. PageRank é derivado.
6. resumos são derivados.
7. context packs são derivados.
8. respostas são derivadas.
9. qualquer índice deve poder ser apagado e reconstruído.
10. nenhuma informação existirá apenas dentro de um vetor.

### 6.2 Proveniência obrigatória

Todo registro derivado deve conter:

- `run_id`;
- `step_run_id`;
- `source_id`;
- `document_id`;
- `document_version_id`;
- `chunk_id`, quando aplicável;
- `extractor`;
- `extractor_version`;
- `model_provider`, quando aplicável;
- `model_id`, quando aplicável;
- `prompt_id`;
- `prompt_version`;
- `schema_version`;
- `created_at`;
- `content_hash`.

### 6.3 IA não é autoridade

Um modelo pode:

- sugerir entidades;
- sugerir relações;
- extrair claims;
- classificar tópicos;
- resumir;
- responder;
- indicar contradições;
- estimar relevância.

Um modelo não pode:

- alterar o conteúdo bruto;
- remover evidências;
- definir sozinho que uma claim é verdadeira;
- promover uma regra;
- cruzar escopos não autorizados;
- executar ações externas;
- alterar parâmetros de segurança;
- modificar o próprio provider;
- escolher silenciosamente um modelo cloud;
- escrever em fontes externas.

### 6.4 Fail closed

Quando uma etapa obrigatória não puder ser executada:

- o run deve ser marcado como `BLOCKED`, `FAILED` ou `DEGRADED`;
- o motivo deve ser persistido;
- o sistema não deve inventar um resultado substituto;
- a etapa posterior não deve assumir sucesso;
- um manifest de eval não pode registrar `PASSING` sem casos executados.

### 6.5 Local-first real

Por padrão:

- o runtime do produto não possui chamadas a providers cloud;
- o Ollama roda no host ou no mesmo Docker Compose;
- os dados permanecem em volumes locais;
- o Qdrant não é exposto em interface pública;
- a API é vinculada a `127.0.0.1` no desenvolvimento;
- o tráfego entre serviços ocorre pela rede interna do Compose;
- o acesso externo de ingestão web é explícito e separado do acesso do modelo.

---

## 7. Requisitos

### 7.1 Requisitos funcionais

#### FR-001 — Ingestão idempotente

A mesma fonte, com o mesmo conteúdo e a mesma configuração, não deve criar uma nova versão lógica nem duplicar chunks.

#### FR-002 — Versionamento de conteúdo

Quando o conteúdo de uma fonte mudar, uma nova `DocumentVersion` deve ser criada sem apagar a versão anterior.

#### FR-003 — Conteúdo bruto imutável

O conteúdo bruto deve ser armazenado por hash e nunca alterado in place.

#### FR-004 — Histórico de pesquisa

O adapter deve importar consultas e visitas de arquivos ou bancos locais suportados, sempre por cópia read-only.

#### FR-005 — YouTube

O adapter deve preservar URL, título, canal, data disponível, capítulos, legenda, idioma e timestamps.

#### FR-006 — Fallback de transcrição

Quando não houver legenda utilizável, o sistema poderá usar áudio temporário e `faster-whisper`, desde que a captura tenha sido explicitamente solicitada e autorizada.

#### FR-007 — Web

O sistema deve capturar apenas URLs explícitas ou selecionadas, sem crawling recursivo por padrão.

#### FR-008 — PDF

O sistema deve preservar página, ordem de leitura, títulos, tabelas e metadados disponíveis.

#### FR-009 — Chunking estrutural

Chunks devem respeitar a estrutura antes de usar limites de tamanho.

#### FR-010 — Embeddings

Cada chunk elegível deve possuir embedding associado a `embedding_model_id` e `embedding_dimensions`.

#### FR-011 — Reindexação

Trocar o modelo de embeddings deve criar um novo índice, sem sobrescrever silenciosamente o anterior.

#### FR-012 — Entidades

Entidades extraídas devem carregar tipo, nome canônico, aliases, evidências e confiança.

#### FR-013 — Claims

Claims devem apontar para pelo menos um `EvidenceSpan`.

#### FR-014 — Relações

Relações geradas por IA sem evidência devem ser rejeitadas pelo schema.

#### FR-015 — Quarentena

Inferências novas devem entrar como `CANDIDATE` ou `QUARANTINED`.

#### FR-016 — Grafo versionado

Cada rebuild deve produzir `GraphSnapshot`.

#### FR-017 — Comunidades

O sistema deve executar Louvain no MVP e registrar parâmetros e seed.

#### FR-018 — Query híbrida

Toda consulta deve poder combinar busca lexical e busca densa.

#### FR-019 — Expansão em grafo

O Query Engine deve expandir candidatos por relações configuráveis e número máximo de saltos.

#### FR-020 — Personalized PageRank

O Query Engine deve usar nós-semente derivados da consulta para calcular relevância estrutural.

#### FR-021 — Diversidade

O resultado final deve reduzir redundância entre chunks do mesmo documento ou comunidade.

#### FR-022 — Context pack

O resultado da recuperação deve ser serializado em contrato versionado.

#### FR-023 — Resposta fundamentada

O agente deve citar `document_id`, `chunk_id` e localização da evidência.

#### FR-024 — Abstenção

O agente deve ser capaz de retornar “evidência insuficiente”.

#### FR-025 — Modo degradado

Sem modelo de chat, o sistema deve continuar capaz de recuperar evidências.

#### FR-026 — Reprodutibilidade

Parâmetros, versões e seeds devem ser registrados.

#### FR-027 — CLI

Devem existir comandos para ingestão, build, query, inspeção, eval e reconstrução.

#### FR-028 — API

Devem existir endpoints mínimos para health, ingest, runs, query e evidence.

#### FR-029 — Workflow

Cada pipeline relevante deve possuir workflow explícito, estados e política de retry.

#### FR-030 — Auditoria

Toda execução deve gerar eventos estruturados.

### 7.2 Requisitos não funcionais

#### NFR-001 — Operação local

O MVP deve rodar em uma máquina única com Docker Compose.

#### NFR-002 — CPU-first

Nenhuma funcionalidade deve exigir GPU para ser testada, embora a performance possa ser inferior.

#### NFR-003 — Portabilidade

O runtime deve operar em Linux e Docker Desktop/WSL2, respeitadas as limitações de GPU.

#### NFR-004 — Segurança

Nenhum segredo será incluído em imagem, repositório ou arquivo de exemplo versionado.

#### NFR-005 — Testabilidade

Funções determinísticas devem ser testáveis sem Ollama ou Qdrant.

#### NFR-006 — Contratos fechados

Modelos Pydantic devem usar `extra="forbid"`.

#### NFR-007 — Observabilidade

Cada etapa deve emitir duração, status, contadores e erro estruturado.

#### NFR-008 — Reconstrução

Um comando deve reconstruir FTS, Qdrant e SmartGraph a partir do lakehouse.

#### NFR-009 — Controle de recursos

Devem existir limites de tamanho, timeout, concorrência e contexto.

#### NFR-010 — Backpressure

A ingestão não deve criar chamadas ilimitadas ao modelo.

#### NFR-011 — Determinismo parcial

Algoritmos de grafo devem usar seed fixa quando suportado.

#### NFR-012 — Compatibilidade de schema

Migrações devem ser explícitas e reversíveis quando possível.

---

## 8. Arquitetura lógica

```mermaid
flowchart TB
    subgraph SOURCES["Fontes locais e explicitamente autorizadas"]
        H["Histórico de pesquisa/navegação"]
        Y["YouTube: metadados, legendas ou áudio temporário"]
        W["Artigos e páginas web"]
        P["PDFs e documentos"]
    end

    subgraph INGEST["Data Plane — ingestão determinística"]
        C["Capture"]
        F["Fingerprint + canonicalização"]
        R["Parse"]
        N["Normalize"]
        K["Chunk"]
    end

    subgraph LAKE["Semantic Lakehouse"]
        B["Bronze — bruto imutável"]
        S["Silver — documentos, blocos e chunks"]
        G["Gold — entidades, claims, relações, comunidades"]
        D["DuckDB — catálogo, views e FTS"]
    end

    subgraph AI["Intelligence Plane"]
        O["Ollama Provider"]
        E["Embeddings"]
        X["Extração estruturada"]
        Q["Qdrant"]
        SG["SmartGraph"]
    end

    subgraph QUERY["Query Engine"]
        L["BM25"]
        V["Dense retrieval"]
        RF["RRF"]
        EX["Expansão em grafo"]
        PR["Personalized PageRank"]
        RR["Rerank + diversidade"]
        CP["Context Pack"]
    end

    subgraph AGENT["Product Agent"]
        LG["LangGraph"]
        A["Resposta fundamentada"]
        AB["Abstenção / pedido de evidência"]
    end

    H --> C
    Y --> C
    W --> C
    P --> C
    C --> B
    C --> F --> R --> N --> K --> S
    S --> D
    S --> E --> Q
    S --> X --> G
    G --> SG
    D --> L
    Q --> V
    L --> RF
    V --> RF
    RF --> EX --> PR --> RR --> CP
    CP --> LG
    O --> E
    O --> X
    O --> LG
    LG --> A
    LG --> AB