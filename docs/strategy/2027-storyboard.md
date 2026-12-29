# Storyboard estratégico 2027
## Da engenharia de sistemas à inteligência temporal

**Projeto-âncora:** ChronosLens  
**Versão:** 1.0  
**Data:** 29 de dezembro de 2026  
**Estado:** proposta estratégica para revisão e aprovação humana  
**Horizonte:** Quadro 0 (dezembro de 2026), Q1–Q4 de 2027 e Quadro 5 (dezembro de 2027)

> **Tese orientadora:** 2027 deve transformar experiência acumulada em engenharia, estudo de fundamentos e capacidade empreendedora em um ativo próprio de pesquisa e tecnologia. O objetivo não é estudar muitas disciplinas em paralelo nem construir uma plataforma completa por antecipação. É provar, em etapas, que dados temporais contextualizados podem produzir conhecimento útil, comunicável e economicamente capturável.

---

## Como ler este storyboard

DIKW é uma progressão de responsabilidade, não uma sequência de pastas nem quatro projetos independentes:

- **Data:** preservar observações e sua proveniência.
- **Information:** transformar observações em medidas comparáveis, sem apagar as diferenças entre fontes.
- **Knowledge:** relacionar conceitos, eventos e evidências para identificar padrões e formular hipóteses.
- **Wisdom:** comunicar o que os resultados permitem concluir, explicitar incertezas e apoiar decisões humanas.

As camadas se acumulam e retroalimentam as anteriores. Uma descoberta semântica pode exigir nova coleta; um problema de visualização pode revelar uma falha de modelagem; uma pergunta de mercado pode mudar quais fenômenos merecem ser estudados.

### Regras de foco para 2027

1. **Um projeto-âncora técnico:** ChronosLens. Outras iniciativas não devem abrir frentes concorrentes dentro do seu roadmap.
2. **Uma fatia vertical antes da plataforma completa:** uma pergunta, um conceito, uma fonte temporal, uma fonte contextual, uma análise reproduzível e uma visualização.
3. **Fundamentos aplicados a problemas reais:** a leitura deve produzir experimentos, decisões, notas técnicas ou mudanças verificáveis no sistema.
4. **Infraestrutura proporcional à evidência:** PostgreSQL primeiro; TimescaleDB, Redis, broker, serviços separados e outras peças entram somente quando medições e requisitos justificarem.
5. **Pesquisa não é causalidade automática:** proximidade temporal entre evento e pico é evidência de associação, não prova de causa.
6. **Monetização sem consultoria sob medida é possível, mas não sem alguém que atribua valor:** relatórios, briefings, assinaturas, dados licenciados, API, educação e patrocínio são formatos possíveis; a escolha depende de comportamento de compra observado, não de preferência interna.

### Fronteiras do portfólio

- **ChronosLens:** laboratório de pesquisa e futuro produto de inteligência temporal.
- **Agentoria:** publicação, pesquisa, distribuição de propriedade intelectual e formação de audiência a partir dos achados.
- **Marca pessoal:** explicação pública dos fundamentos, métodos e descobertas; construção de autoridade técnica e intelectual.
- **Napse:** tese separada de capacidade operacional para empresas. Pode ter uma função própria de geração de receita, mas não deve transformar o ChronosLens em software sob encomenda nem sequestrar seu roadmap.
- **Cicloppe:** empreendimento criativo independente; não precisa ser artificialmente conectado ao ChronosLens.

A ideia é criar sinergia por ativos e distribuição, não misturar marcas, públicos ou propostas de valor.

---

# Quadro 0 — Ponto de partida
**Período:** 29–31 de dezembro de 2026

### 1. Cena Visual (Descrição para desenho/diagrama)

Uma mesa de engenharia vista de cima. Há livros abertos, cadernos de arquitetura, diagramas de sistemas, repositórios e projetos em diferentes estágios. No centro, um monitor exibe uma timeline vazia com uma única pergunta: **“Como um conceito muda de significado, contexto e atenção ao longo do tempo?”**

Ao lado da tela, uma ficha chamada *ChronosLens v0.1*. Ela não representa um produto pronto: representa uma hipótese de pesquisa que agora precisa ser operacionalizada. Ao fundo, uma estante separa fundamentos, pesquisa aplicada e estratégia de negócios.

### 2. Camada DIKW & Mentalidade

**Estado de transição: da experiência acumulada para uma pergunta investigável.**

O repertório técnico já é amplo — oito anos de desenvolvimento, formação técnica e duas graduações —, mas o próximo salto não virá de acumular mais tecnologias. Virá de escolher um problema que obrigue a conectar engenharia, matemática, semântica e interpretação.

A mudança de mentalidade é sair de “consigo construir sistemas” para “consigo formular uma pergunta relevante, produzir evidência confiável e explicar o que ela significa”.

O inventário do repositório `snapshot` é contexto e memória de trabalho, não uma prova de que o ChronosLens já esteja implementado. A especificação v0.1 é a baseline conceitual; decisões de arquitetura ainda precisam de ADRs e validação.

### 3. Fundamentos na Prateleira (Leituras-chave)

- **Thinking in Systems — Donella H. Meadows:** estoques, fluxos, feedback, atrasos e pontos de alavancagem.
- **The Art of Doing Science and Engineering — Richard Hamming:** escolha de problemas relevantes, qualidade do raciocínio e rigor experimental.
- **The Mom Test — Rob Fitzpatrick:** aprender a investigar necessidades sem induzir respostas ou confundir elogios com demanda.

Não transformar a leitura em uma lista de páginas concluídas. Cada leitura deve alimentar uma pergunta, um experimento ou uma decisão.

### 4. Entregável no App (ChronosLens)

- Consolidar a pergunta central e delimitar o primeiro caso de estudo.
- Criar um glossário inicial que diferencie **conceito**, **expressão/termo**, **domínio**, **observação**, **evento**, **evidência** e **hipótese**.
- Definir o que a v0.1 não tentará resolver: cobertura universal de fontes, causalidade automática, predição de adoção e arquitetura distribuída prematura.
- Registrar os riscos centrais: acesso às fontes, viés de amostragem, comparabilidade estatística, ambiguidade semântica, custos e direitos de uso.
- Preparar a primeira lista de ADRs; nenhuma tecnologia de infraestrutura fica irrevogavelmente decidida neste quadro.

**Critério de saída:** uma pergunta de pesquisa delimitada, um conceito candidato e uma definição verificável de “primeira fatia funcional”.

### 5. Alavanca de Negócios & Posicionamento

Posicionar a jornada como a construção de um laboratório independente de inteligência temporal, não como mais um projeto de portfólio de programação.

Agentoria pode começar a documentar a investigação como diário de pesquisa: hipóteses, leituras, experimentos, erros metodológicos e resultados. A marca pessoal apresenta o raciocínio e os fundamentos. A Napse permanece uma frente de negócio distinta, com seus próprios critérios de foco e receita.

**Resultado de posicionamento:** engenheiro que investiga sistemas complexos e transforma investigação em instrumentos de conhecimento.

---

# Quadro 1 — Q1: Construir o observatório
**Período:** janeiro–março de 2027  
**Foco DIKW:** Data → Information

### 1. Cena Visual (Descrição para desenho/diagrama)

Uma estação de coleta organizada. À esquerda, fontes externas — Trends, publicações, notícias e repositórios técnicos. No centro, um pipeline transparente separa dados brutos, observações validadas e séries derivadas. À direita, um banco temporal e uma primeira curva aparecem na tela. Cada ponto possui uma etiqueta de origem, horário e transformação.

O protagonista não está olhando para um dashboard colorido; está inspecionando a confiabilidade do sinal que alimenta o dashboard.

### 2. Camada DIKW & Mentalidade

**Dominar Data e Information.**

Data é aquilo que a fonte efetivamente entregou. Information é o resultado de limpeza, alinhamento, agregação e normalização, com as transformações preservadas.

A mudança de pensamento é deixar de tratar “um número no gráfico” como verdade isolada. Todo valor depende de fonte, consulta, período, geografia, granularidade, método de amostragem e versão da transformação.

Conceitos importantes:

- Um termo de busca não é necessariamente um conceito.
- Um índice relativo não é volume absoluto de buscas.
- Z-Score permite analisar desvios em relação a uma distribuição de referência; não torna, por si só, métricas heterogêneas diretamente comparáveis.
- Data de ocorrência, data de publicação e data de coleta são tempos diferentes.
- Dados brutos devem ser preservados; transformações devem ser reproduzíveis.

### 3. Fundamentos na Prateleira (Leituras-chave)

- **Designing Data-Intensive Applications (2ª edição) — Martin Kleppmann e Chris Riccomini:** modelagem, armazenamento, replicação, consistência e processamento.
- **Thinking in Systems — Donella Meadows:** fluxos, feedback e atrasos aplicados à dinâmica de atenção.
- **The Art of Doing Science and Engineering — Richard Hamming:** método, ruído, sinais e desenho de experimentos.
- **The Mom Test — Rob Fitzpatrick:** entrevistas exploratórias com pesquisadores, analistas, editores e potenciais usuários.

### 4. Entregável no App (ChronosLens)

Construir a primeira fatia vertical:

1. **Domínio:** `Concept`, expressões/termos associados, domínios de origem e emergentes, região e idioma.
2. **Observação:** fonte, consulta/parâmetros, valor original, período observado, instante de coleta, granularidade e metadados.
3. **Derivação:** valor normalizado, janela de referência, método, parâmetros e versão do algoritmo.
4. **Evento:** registro de evento externo com data de ocorrência, data de publicação, fonte e evidências.
5. **Persistência:** armazenamento bruto imutável ou append-only e tabelas derivadas reconstruíveis.
6. **Ingestão:** identificador de execução, chave de idempotência, deduplicação e reprocessamento explícito.

**Plano técnico do trimestre:**

- Janeiro: glossário, modelo conceitual, ADR-001, escolha inicial de armazenamento e contratos de dados.
- Fevereiro: primeiro importador/conector temporal, persistência bruta, registro de linhagem e uma fonte contextual simples.
- Março: normalização inicial, consulta temporal, testes de idempotência e primeiro gráfico interno.

O primeiro experimento deve acompanhar **um conceito bem delimitado** — por exemplo, “agentes de IA” — e não tentar cobrir dezenas de temas. A escolha final deve considerar disponibilidade, qualidade e ambiguidade dos dados.

**Decisão de fonte obrigatória:** a documentação oficial consultada em dezembro de 2026 apresenta a API do Google Trends como alfa com acesso limitado e janela móvel de cinco anos. O projeto deve solicitar acesso, mas não depender da aprovação. A alternativa inicial pode ser importação auditável de exportações, outra fonte licenciada ou um provedor avaliado. A meta de 5–10 anos exige cobertura adicional de outras fontes ou uma revisão explícita do requisito; não se deve inventar continuidade histórica. A escala consistente da API continua representando interesse de pesquisa, não contagem absoluta de buscas.

**Critério de saída:** para um conceito, conseguir reproduzir a série desde a observação original, reexecutar a ingestão sem duplicação e explicar cada transformação.

### 5. Alavanca de Negócios & Posicionamento

Publicar o primeiro *research log* da Agentoria: uma pergunta, a metodologia, as fontes, limitações e o que os dados permitem afirmar.

Executar conversas exploratórias para descobrir quem precisa acompanhar a evolução de conceitos e que decisão essa informação ajuda a tomar: pesquisadores, estrategistas, publishers, consultorias, equipes de produto ou investidores. Não vender funcionalidades imaginárias; investigar problemas e decisões recorrentes.

**Resultado de posicionamento:** demonstrar rigor de engenharia e método de pesquisa, com uma primeira evidência pública de execução.

---

# Quadro 2 — Q2: Tornar o observatório confiável
**Período:** abril–junho de 2027  
**Foco DIKW:** Information confiável e operacional

### 1. Cena Visual (Descrição para desenho/diagrama)

Uma sala de controle de infraestrutura. O pipeline do primeiro quadro agora atravessa limites de rede, filas e serviços externos. Há painéis de disponibilidade, latência, tentativas, falhas e qualidade dos dados. Uma fronteira de segurança destaca credenciais, permissões e conteúdo externo não confiável.

O sistema continua pequeno, mas agora consegue explicar quando está degradado e por que uma coleta falhou.

### 2. Camada DIKW & Mentalidade

**Dominar resiliência, segurança e observabilidade como propriedades do sistema.**

A mudança de mentalidade é deixar de perguntar apenas “o código funciona?” e começar a perguntar:

- O que acontece quando a fonte muda o schema?
- Como evitar duplicações após timeout ou reexecução?
- Como detectar dados atrasados, incompletos ou anormais?
- Qual é o limite de custo e de chamadas?
- O que um agente ou pipeline pode fazer com conteúdo externo malicioso?
- Como recuperar o serviço sem corromper o histórico?

Cibernética e IoT entram como lentes para entender redes, sensores, feedback e sistemas ciberfísicos — não como uma nova frente de construção de hardware paralela ao ChronosLens.

### 3. Fundamentos na Prateleira (Leituras-chave)

- **Security Engineering — Ross Anderson:** ameaças, mecanismos de segurança, falhas e incentivos.
- **Computer Networks — Andrew Tanenbaum** (ou *The TCP/IP Guide* como referência): redes, protocolos, latência e comportamento de sistemas distribuídos.
- **Designing Data-Intensive Applications — Kleppmann e Riccomini:** confiabilidade, consistência, filas, logs e falhas parciais.

### 4. Entregável no App (ChronosLens)

- Política de timeout, retry limitado, exponential backoff e circuit breaker nos conectores.
- Fila de reprocessamento e dead-letter queue somente quando a operação assíncrona justificar sua existência.
- Rate limiting, controle de concorrência e orçamento por fonte.
- Gestão de credenciais fora do código; autenticação e autorização nas superfícies expostas.
- Threat model com fronteiras de confiança, superfícies de ataque, abuso de API, supply chain e conteúdo externo.
- Logs JSON, métricas de sucesso, latência, atraso de coleta, taxa de reprocessamento e falhas por fonte.
- Testes de falhas: indisponibilidade da fonte, resposta parcial, duplicação, schema inesperado e restauração.
- Primeiro benchmark de leitura histórica. A meta de **<300 ms** será avaliada para consultas definidas, volume e hardware conhecidos; não será declarada como garantia universal.

**Critério de saída:** o sistema detecta falhas, declara seu modo degradado, recupera coletas e preserva a linhagem sem mascarar erros.

### 5. Alavanca de Negócios & Posicionamento

Confiabilidade e transparência passam a ser parte do produto: fontes identificadas, métodos publicados, limitações declaradas e histórico reproduzível.

Criar uma amostra de briefing temporal — por exemplo, um relatório mensal sobre a evolução de uma categoria tecnológica — e testar disposição real de pagamento. O formato pode ser relatório avulso, briefing recorrente ou assinatura editorial; a infraestrutura não deve ser construída antes dessa validação.

**Resultado de posicionamento:** não apenas alguém que detecta tendências, mas alguém que sabe demonstrar a procedência e os limites da informação.

---

# Quadro 3 — Q3: Descobrir relações e mudanças de significado
**Período:** julho–setembro de 2027  
**Foco DIKW:** Knowledge

### 1. Cena Visual (Descrição para desenho/diagrama)

Um laboratório semântico. A tela central exibe um conceito-âncora rodeado de termos relacionados. As conexões mudam conforme o usuário percorre janelas temporais: 2018, 2020, 2023, 2025 e 2027. Algumas palavras aparecem, desaparecem ou migram entre domínios. Na lateral, artigos e eventos são apresentados como evidências, não como explicações automáticas.

### 2. Camada DIKW & Mentalidade

**Dominar a passagem de padrões para conhecimento fundamentado.**

A mudança de pensamento é deixar de apenas observar que uma curva subiu e investigar o que mudou no contexto:

- Quais expressões passaram a coocorrer com o conceito?
- O conceito migrou para outro domínio?
- O vocabulário emergente representa um novo uso, um homônimo ou apenas mudança de fonte?
- A alteração é persistente ou sazonal?
- Quais eventos são temporalmente compatíveis com a mudança?
- Quais explicações alternativas continuam possíveis?

Embeddings são instrumentos, não definições de significado. Coocorrência é associação observada, não causalidade. Todo resultado deve carregar idioma, janela temporal, fonte, modelo, parâmetros e confiança.

### 3. Fundamentos na Prateleira (Leituras-chave)

- **Speech and Language Processing — Daniel Jurafsky e James H. Martin:** representação linguística, embeddings, semântica, classificação e tópicos.
- **Forecasting: Principles and Practice — Rob J. Hyndman e George Athanasopoulos:** decomposição, sazonalidade, previsão, resíduos e detecção de anomalias.
- **The Art of Doing Science and Engineering — Richard Hamming:** revisão de hipóteses, qualidade de evidência e limites das inferências.

### 4. Entregável no App (ChronosLens)

- Pipeline NLP para coleta, limpeza, segmentação, classificação e extração de termos.
- Cálculo de coocorrência em janelas temporais comparáveis.
- Embeddings com modelo e versão registrados; testes para distinguir drift real de mudanças causadas pelo próprio modelo.
- Representação explícita de domínio original, domínio emergente e validade temporal das atribuições.
- Detecção de anomalias e pontos de mudança com baseline e avaliação em amostras anotadas.
- Recuperação de documentos e eventos candidatos relacionados a uma mudança.
- Camada de evidências que registre proximidade temporal, relevância semântica, diversidade de fontes e confiança.
- Conjunto de avaliação com exemplos positivos, negativos, homônimos e mudanças reais de domínio.

**Escopo experimental:** um caso principal aprofundado e dois casos contrastantes para verificar se o método se generaliza. O sistema deverá ser capaz de dizer “não há evidência suficiente”.

**Critério de saída:** produzir ao menos um dossiê reproduzível de evolução semântica, com método, evidências, alternativas e limites explicitados.

### 5. Alavanca de Negócios & Posicionamento

A Agentoria deixa de publicar apenas o processo de construção e passa a publicar descobertas originais: estudos de caso, mapas de mudança semântica e relatórios de evolução de categorias tecnológicas ou culturais.

Testar um produto de conhecimento pago, sem depender de implantação personalizada: relatório especializado, briefing para assinantes, observatório temático, benchmark ou licença de dados. Comparar interesse declarado com comportamento concreto de compra.

**Resultado de posicionamento:** tornar-se uma fonte reconhecível de análise temporal e semântica, sustentada por método próprio e evidência verificável.

---

# Quadro 4 — Q4: Transformar conhecimento em experiência e decisão
**Período:** outubro–dezembro de 2027  
**Foco DIKW:** Wisdom

### 1. Cena Visual (Descrição para desenho/diagrama)

Uma interface ampla e limpa. No centro, uma timeline horizontal reúne a curva de atenção e seus intervalos. Marcadores representam eventos; uma faixa inferior mostra a mudança de vocabulário; um painel lateral explica o contexto, as fontes e a confiança das relações. O usuário pode alternar períodos e domínios sem perder a orientação.

A visualização é editorial: cada elemento tem uma função narrativa, não apenas decorativa.

### 2. Camada DIKW & Mentalidade

**Dominar síntese, comunicação e julgamento.**

A mudança de mentalidade é sair de “o algoritmo encontrou um padrão” para “o que uma pessoa pode concluir ou decidir com segurança a partir deste conjunto de evidências?”.

A experiência deve responder claramente:

1. O que mudou?
2. Quando mudou?
3. Em qual domínio ou contexto?
4. Quais dados e fontes sustentam a interpretação?
5. Qual é o grau de confiança?
6. O que ainda não sabemos?

A camada Wisdom não é uma camada de certeza absoluta. É a capacidade de transformar conhecimento em compreensão contextualizada, reconhecendo incertezas e preservando a decisão humana.

### 3. Fundamentos na Prateleira (Leituras-chave)

- **Storytelling com Dados — Cole Nussbaumer Knaflic:** hierarquia visual, narrativa e redução de carga cognitiva.
- **Inspired — Marty Cagan:** descoberta e desenvolvimento de produtos orientados a problemas reais.
- **Crossing the Chasm — Geoffrey Moore:** posicionamento e adoção por segmentos específicos.
- **The Mom Test — Rob Fitzpatrick:** consulta recorrente para evitar confundir interesse com demanda.

### 4. Entregável no App (ChronosLens)

- Timeline interativa com curva de atenção, eventos e faixas de evolução semântica.
- Filtros por conceito, termo, domínio, fonte, idioma, região e período.
- Painel contextual com documentos, datas, relações, confiança e proveniência.
- Separação visual entre dado observado, transformação matemática, associação e hipótese explicativa.
- Exportação de um dossiê ou narrativa de pesquisa com fontes e metodologia.
- Telemetria de produto para observar consultas, filtros usados, abandono, exportações e tarefas concluídas.
- Benchmark de latência para consultas de referência; medir antes de particionar ou adotar componentes adicionais.
- Beta limitado com usuários externos e registro sistemático de problemas de compreensão.

**Critério de saída:** uma pessoa que não participou do desenvolvimento consegue explorar um caso, compreender a conclusão, verificar as fontes e identificar os limites da análise.

### 5. Alavanca de Negócios & Posicionamento

Escolher o formato comercial com base nos sinais obtidos durante Q1–Q3. As opções incluem:

- **Pesquisa como produto:** relatórios, briefings e observatórios pagos.
- **Acesso recorrente:** assinatura para acompanhar categorias, conceitos e sinais.
- **Infraestrutura de dados:** API, datasets ou licenciamento, se houver demanda e direitos de uso claros.
- **Educação e propriedade intelectual:** cursos, workshops, palestras e materiais metodológicos.

Não lançar todas as opções. Escolher uma oferta principal, testar preço, frequência de uso, retenção e custo de produção. Um produto de pesquisa pode gerar receita sem projetos de consultoria sob medida; isso ainda exige compradores e distribuição.

**Resultado de posicionamento:** ChronosLens como produto de inteligência temporal; Agentoria como canal de pesquisa e IP; marca pessoal como canal de autoridade e ensino. A Napse segue com sua própria tese operacional, sem ser confundida com o produto de pesquisa.

---

# Quadro 5 — Visão de chegada
**Período:** dezembro de 2027

### 1. Cena Visual (Descrição para desenho/diagrama)

Um observatório em funcionamento. A tela principal mostra diferentes conceitos ao longo do tempo; ao lado, um relatório publicado, uma biblioteca de métodos e uma demonstração do produto. A mesa não está mais coberta de projetos dispersos: há um sistema de pesquisa reproduzível, uma interface utilizável e uma agenda editorial baseada em descobertas próprias.

O protagonista apresenta um estudo: não vende a promessa de prever o futuro, demonstra como uma transformação foi observada, contextualizada e interpretada.

### 2. Camada DIKW & Mentalidade

**DIKW integrado: da observação à interpretação responsável.**

A competência distintiva deixa de ser apenas implementar software ou dominar ferramentas de IA. Passa a ser formular perguntas sistêmicas, construir instrumentos para investigá-las e comunicar conclusões com rigor.

A identidade profissional pretendida é a de um **engenheiro de sistemas e pesquisador aplicado**, capaz de atravessar arquitetura, dados, semântica e estratégia de produto — sem abandonar os primeiros princípios.

### 3. Fundamentos na Prateleira (Leituras-chave)

Neste quadro, a prioridade é sintetizar, não abrir uma nova lista:

- Meadows e Wiener para sistemas, controle e feedback.
- Hamming para método, pensamento crítico e seleção de problemas.
- Kleppmann e Riccomini para infraestrutura de dados confiável.
- Anderson e Tanenbaum para segurança e redes.
- Jurafsky e Martin, Hyndman e Athanasopoulos para linguagem e tempo.
- Knaflic, Cagan, Fitzpatrick e Moore para experiência, descoberta e adoção.

O resultado intelectual será uma biblioteca de notas próprias, conectando cada fundamento a uma decisão, experimento ou limitação observada no ChronosLens.

### 4. Entregável no App (ChronosLens)

**Estado de chegada pretendido — não uma promessa de plataforma completa:**

- Beta funcional de pesquisa temporal, com escopo e fontes documentados.
- Pipeline reproduzível, ingestão idempotente e linhagem até a observação original.
- Um caso principal e pelo menos dois casos contrastantes documentados.
- Detecção temporal e análise semântica avaliadas em dados de referência.
- Timeline que permita explorar curvas, eventos, domínios e evidências.
- Método documentado, limitações explícitas e exportação de dossiês.
- Métricas operacionais e de produto suficientes para decidir a próxima evolução.

**Prova de negócio:** testar pelo menos uma oferta paga de conhecimento ou acesso, ou concluir — com evidências — que o formato escolhido não encontrou demanda e precisa mudar. Um resultado negativo bem medido também é progresso estratégico.

### 5. Alavanca de Negócios & Posicionamento

Ao final de 2027, a jornada deve ter produzido três ativos que se reforçam:

1. **Ativo tecnológico:** ChronosLens, instrumento próprio de investigação temporal.
2. **Ativo intelectual:** método, estudos de caso, dados derivados permitidos e propriedade intelectual distribuída pela Agentoria.
3. **Ativo reputacional:** autoridade pública em engenharia de sistemas, inteligência temporal e interpretação de transformações tecnológicas e culturais.

O posicionamento deixa de ser “desenvolvedor que também estuda IA” e passa a ser **engenheiro e pesquisador independente que constrói instrumentos para compreender a evolução de ideias, tecnologias e comportamentos**.

A conquista central não é ter uma aplicação com muitas funcionalidades. É possuir um método que funciona, um produto que o expressa, uma audiência que reconhece seu valor e uma hipótese de monetização testada no mundo real.

---

## Linha do tempo resumida — Mermaid

```mermaid
flowchart LR
    P0["QUADRO 0 · DEZ/2026<br/>Ponto de partida<br/>Experiência + hipótese + foco"] 
    Q1["Q1 · JAN–MAR<br/>DATA → INFORMATION<br/>Modelo + ingestão + normalização"]
    Q2["Q2 · ABR–JUN<br/>INFORMATION CONFIÁVEL<br/>Resiliência + segurança + observabilidade"]
    Q3["Q3 · JUL–SET<br/>KNOWLEDGE<br/>NLP + drift + eventos + evidências"]
    Q4["Q4 · OUT–DEZ<br/>WISDOM<br/>Timeline + storytelling + beta"]
    P5["QUADRO 5 · DEZ/2027<br/>Visão de chegada<br/>Produto + método + IP + autoridade"]

    P0 --> Q1 --> Q2 --> Q3 --> Q4 --> P5

    subgraph DISTRIBUICAO["Distribuição e negócio — trilha contínua"]
        A["Agentoria<br/>Pesquisa e publicação"]
        B["Marca pessoal<br/>Autoridade e ensino"]
        C["Oferta validada<br/>Relatórios, briefings,<br/>assinatura ou dados"]
        A --> B --> C
    end

    Q1 -. evidências .-> A
    Q3 -. descobertas .-> A
    Q4 -. produto .-> C

    classDef foundation fill:#182f2b,stroke:#6aa895,color:#ffffff
    classDef data fill:#203747,stroke:#75b5ce,color:#ffffff
    classDef knowledge fill:#3b3157,stroke:#ac95dd,color:#ffffff
    classDef wisdom fill:#51412c,stroke:#d4b16e,color:#ffffff
    class P0 foundation
    class Q1,Q2 data
    class Q3 knowledge
    class Q4,P5 wisdom
```

---

## Referências externas e premissas técnicas

- [Documentação oficial da API Google Trends](https://developers.google.com/search/apis/trends?hl=pt-br) — acesso alfa, cobertura documentada de cinco anos e agregações temporais.
- [Anúncio oficial da API Google Trends, 24 de julho de 2025](https://developers.google.com/search/blog/2025/07/trends-api?hl=pt-BR) — explica a escala consistente entre solicitações e ressalta que os dados representam interesse de pesquisa, não volume absoluto.

## Condição de revisão

Este documento é uma direção estratégica para 2027, não uma sequência de compromissos irreversíveis. Escopo, fontes, métodos, stack, orçamento e formato comercial devem ser revistos quando houver evidência nova. Alterações de arquitetura que afetem contratos ou dados devem ser registradas em ADRs; hipóteses de mercado devem permanecer identificadas como hipóteses até serem testadas.
