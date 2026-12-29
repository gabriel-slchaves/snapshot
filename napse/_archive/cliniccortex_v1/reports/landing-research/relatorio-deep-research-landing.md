# Relatorio de Deep Research da Landing Page ClinicCortex

Data: 06/05/2026  
URL analisada: http://localhost:3000  
Projeto: C:\Users\Usuário\Desktop\cliniccortex_v1

## 1. Sumario executivo

A landing page apresenta o ClinicCortex como um agente operacional de IA para clinicas, com foco inicial em agendamento, remarcacao, confirmacao e integracao com Google Calendar. A narrativa nao vende apenas "chatbot"; vende operacao executada, conversao de mensagens em consultas e evolucao para um sistema operacional completo para clinicas, chamado CortexOS.

A pagina tem boa coerencia entre texto, design e produto: o visual escuro, tecnico e hospitalar reforca IA, seguranca e controle; o verde neon/emerald comunica acao, disponibilidade e status operacional; a simulacao de conversa com calendario torna tangivel o resultado prometido.

O funil principal e:

1. Capturar dor: mensagens nao viram consultas por gargalos operacionais.
2. Apresentar tese: contexto + agenda + execucao = consulta agendada.
3. Demonstrar mecanismo: agente entende intencao, consulta RAG, valida agenda e cria evento.
4. Diferenciar: chatbots respondem, ClinicCortex opera.
5. Reduzir risco: escopo administrativo, rastreabilidade, controle e escalonamento humano.
6. Converter: Programa Fundador e demonstracao operacional.

## 2. Metodologia

Fontes analisadas:

- Codigo-fonte dos componentes React/Next em `app/` e `components/`.
- CSS global em `app/globals.css`.
- Assets publicos em `public/`.
- Renderizacao local em Docker via `http://localhost:3000`.
- Screenshots por secao capturados com Chrome Headless/CDP.

Limitacao: o navegador embutido do Codex nao conectou ao backend local de browser-use, entao as capturas visuais foram feitas por Chrome headless local.

## 3. Arquitetura da pagina

Ordem das secoes renderizadas:

1. Navbar fixa
2. Hero
3. Problema
4. Proposta de valor
5. Como funciona
6. MVP
7. Demonstracao do produto
8. Comparacao com chatbots
9. Seguranca e conformidade
10. Roadmap
11. Metricas
12. Programa Fundador
13. FAQ
14. CTA final
15. Footer

Componentes principais:

- `app/page.tsx`
- `components/layout/Navbar.tsx`
- `components/sections/HeroSection.tsx`
- `components/sections/ProblemSection.tsx`
- `components/sections/ValuePropositionSection.tsx`
- `components/sections/HowItWorksSection.tsx`
- `components/sections/MVPSection.tsx`
- `components/sections/ProductDemoSection.tsx`
- `components/sections/ComparisonSection.tsx`
- `components/sections/SecuritySection.tsx`
- `components/sections/RoadmapSection.tsx`
- `components/sections/MetricsSection.tsx`
- `components/sections/FounderProgramSection.tsx`
- `components/sections/FAQSection.tsx`
- `components/sections/FinalCTASection.tsx`
- `components/layout/Footer.tsx`
- `components/demo/CalendarDemo.tsx`
- `components/three/NeuralSphere.tsx`

## 4. Extracao completa dos textos

### Navbar

Logo:

- ClinicCortex

Links:

- Problema
- Como funciona
- MVP
- Roadmap
- Seguranca
- Demonstracao

CTA:

- Entrar no Programa Fundador

### Hero

Badge:

- Programa Fundador - MVP Operacional em desenvolvimento estrategico

Headline:

- Transforme conversas em consultas agendadas com um Agente Operacional de IA.

Texto de apoio:

- O ClinicCortex entende o contexto da sua clinica, consulta regras internas, verifica disponibilidade e executa agendamentos diretamente no Google Calendar - comecando pela agenda, evoluindo para o sistema operacional completo da clinica.

CTAs:

- Solicitar demonstracao operacional
- Entrar na lista de clinicas fundadoras

Microcopy:

- Primeira versao focada em agendamento, confirmacao e remarcacao assistida por IA.
- Role para explorar

Cards flutuantes:

- Mensagem recebida
- Contexto consultado
- Horario encontrado
- Consulta agendada

### Problema

Headline:

- O problema nao e falta de demanda. E perda de conversao operacional.

Texto de apoio:

- Toda clinica recebe mensagens de pacientes interessados. O problema e que muitas dessas conversas nao viram consulta porque dependem de resposta manual, disponibilidade da recepcao, checagem de agenda, validacao de convenio e envio de instrucoes.

Dores:

- Resposta lenta: Pacientes que nao recebem retorno rapido tendem a procurar outra clinica.
- Agenda manual: Recepcionistas gastam tempo copiando horarios, validando disponibilidade e repetindo informacoes.
- Conversas abandonadas: Leads interessados se perdem no WhatsApp antes de concluir o agendamento.
- Erros operacionais: Agendamentos incorretos, ausencia de preparo e remarcacoes mal conduzidas geram ociosidade.
- Falta de dados: A clinica nao sabe onde perde pacientes, quanto tempo demora para responder ou quais horarios deixam receita na mesa.

### Proposta de valor

Headline:

- Um MVP com nexo causal direto: contexto + agenda + execucao.

Texto de apoio:

- O ClinicCortex foi desenhado para entregar uma unidade de valor clara: transformar uma intencao de agendamento em uma consulta marcada. Ele combina RAG contextual, entendimento conversacional e integracao com agenda para operar o processo administrativo sem depender de uma interface complexa no inicio.

Formula visual:

- Entendimento de intencao
- RAG contextual da clinica
- Consulta de disponibilidade
- Execucao no Google Calendar
- Consulta agendada

Frase de posicionamento:

- "Nao e um chatbot que conversa. E um agente que executa."

### Como funciona

Headline:

- Da primeira mensagem ao agendamento confirmado.

Etapas:

1. Identificacao de intencao: O agente entende se o paciente quer marcar, remarcar, confirmar ou tirar uma duvida administrativa.
2. Coleta de dados: Solicita informacoes essenciais de forma natural e progressiva.
3. Consulta de contexto: Usa RAG para acessar regras da clinica, especialidades, convenios, preparos e duracao dos procedimentos.
4. Verificacao de agenda: Consulta slots disponiveis na agenda integrada.
5. Oferta de horarios: Apresenta opcoes compativeis com as regras da clinica.
6. Confirmacao do paciente: Valida a escolha antes de executar.
7. Agendamento: Cria o evento diretamente no Google Calendar.
8. Instrucoes e confirmacao: Envia dados do agendamento e orientacoes necessarias.
9. Registro auditavel: Armazena o historico da operacao.
10. Escalonamento inteligente: Encaminha casos complexos para atendimento humano.

### MVP

Badge:

- MVP Operacional

Headline:

- O primeiro modulo do CortexOS comeca pela agenda.

Texto de apoio:

- A agenda e o ponto de entrada ideal porque conecta demanda, conversao, capacidade operacional e receita.

Funcionalidades:

- Agendamento via IA: O agente conduz o paciente ate um horario disponivel.
- Integracao com Google Calendar: Criacao e consulta de eventos diretamente na agenda da clinica.
- RAG contextual da clinica: O agente consulta regras, convenios, profissionais, horarios, preparos e politicas administrativas.
- Remarcacao assistida: Fluxos controlados para alteracao de horarios.
- Confirmacao automatica: Envio de confirmacao e instrucoes ao paciente.
- Escalonamento humano: Casos fora da regra sao encaminhados para a equipe.
- Historico operacional: Cada interacao gera registro para acompanhamento e melhoria continua.
- Implantacao assistida: A configuracao inicial e feita junto com a clinica para garantir precisao e seguranca.

### Demonstracao do produto

Headline:

- Veja o ClinicCortex em acao

Texto de apoio:

- Da conversa ao agendamento em segundos.

Cabecalho do chat:

- ClinicCortex
- Agente Operacional

Controles:

- Iniciar
- Executando...
- Repetir

Conversa simulada:

- Paciente: Ola, gostaria de marcar uma consulta com dermatologista.
- Agente: Claro. Voce prefere atendimento particular ou convenio?
- Paciente: Particular.
- Agente: Encontrei horarios disponiveis na terca as 14h30 e quinta as 10h. Qual prefere?
- Paciente: Quinta as 10h.
- Agente: Perfeito. Sua consulta foi agendada. Enviarei as instrucoes agora.

Calendario:

- Google Calendar
- Evento criado
- Consulta Dermatologia

Status operacionais:

- Contexto consultado
- Slot validado
- Evento criado
- Confirmacao enviada

### Comparacao

Headline:

- Chatbots respondem. ClinicCortex opera.

Tabela:

| Chatbots comuns | ClinicCortex |
| --- | --- |
| Respondem perguntas genericas. | Executa tarefas administrativas completas. |
| Passam recados para a recepcao. | Agenda, confirma e registra. |
| Dependem de fluxos rigidos. | Consulta contexto real via RAG. |
| Geram mais mensagens para a equipe. | Reduz carga operacional. |
| Nao entendem regras especificas. | Opera com regras, convenios, profissionais e horarios da clinica. |
| Medem conversa. | Mede consulta agendada, resposta, conversao e ociosidade. |

### Seguranca e conformidade

Badge:

- Seguranca & Conformidade

Headline:

- Inteligente por design. Controlado por seguranca.

Texto principal:

- O ClinicCortex atua exclusivamente na esfera administrativa. Ele nao realiza diagnosticos, nao sugere tratamentos e nao substitui profissionais de saude.
- O agente foi pensado para operar com:

Recursos de seguranca:

- Minimizacao de dados
- Registros auditaveis
- Controle de contexto
- Escalonamento para humanos
- Delimitacao de responsabilidade
- Acesso apenas as informacoes necessarias
- Configuracao assistida das regras da clinica

Quote:

- "Todo ato operacional do agente deve deixar rastro: o que foi entendido, qual regra foi consultada, qual horario foi oferecido e qual acao foi executada."

Texto complementar:

- O ClinicCortex e desenvolvido considerando boas praticas de privacidade, seguranca e conformidade para operacoes clinicas no Brasil.

### Roadmap

Headline:

- Da agenda inteligente ao sistema operacional da clinica.

Texto de apoio:

- O MVP comeca pelo agendamento porque e onde conversa, receita e operacao se encontram. A partir dai, o ClinicCortex evolui para uma camada completa de inteligencia operacional.

Fases:

- Fase 1 - MVP Operacional - Atual: Agente de IA para agendamento, remarcacao, confirmacao e integracao com Google Calendar.
- Fase 2 - Recepcao Inteligente - Proximo: Pre-cadastro, lembretes, instrucoes de preparo, duvidas frequentes e pos-consulta.
- Fase 3 - Camada de Metricas - Roadmap: Dashboard com conversao de leads, tempo de resposta, no-show, horarios ociosos e produtividade.
- Fase 4 - SaaS Operacional - Roadmap: Painel para configurar regras, fluxos, profissionais, unidades, convenios e automacoes.
- Fase 5 - CortexOS - Visao: Sistema operacional completo para clinicas, integrando atendimento, agenda, dados, receita, retencao e performance.

### Metricas

Headline:

- Nao medimos conversas. Medimos operacao.

Metricas demonstrativas:

- 847 - Consultas agendadas: Numero de conversas que viraram horario confirmado.
- 2m 34s - Tempo medio de resposta: Quanto tempo a clinica leva para atender uma intencao de agendamento.
- 73% - Taxa de conversao: Percentual de contatos que evoluem para consulta marcada.
- 12% - Ociosidade da agenda: Janelas vazias que poderiam ser preenchidas.
- 8% - Intervencao humana: Quantidade de casos que precisaram ser assumidos pela equipe.
- R$ 42.5K - Receita potencial recuperada: Estimativa de valor associado aos agendamentos recuperados.

Disclaimer:

- * Exemplo ilustrativo para demonstracao.

### Programa Fundador

Badge:

- Programa Fundador

Headline:

- Entre no Programa Fundador do ClinicCortex.

Texto de apoio:

- Estamos selecionando clinicas para a primeira fase de implantacao assistida do ClinicCortex. As clinicas fundadoras terao acesso prioritario ao agente operacional, acompanhamento proximo na configuracao do contexto e participacao direta na evolucao do produto.

Beneficios:

- Acesso antecipado ao MVP operacional
- Configuracao assistida da base contextual da clinica
- Acompanhamento na implantacao
- Prioridade nas proximas integracoes
- Influencia no roadmap
- Condicoes especiais para migracao futura ao SaaS ClinicCortex

Criterios ideais:

- Clinica privada ou de medio porte
- Uso de agenda digital ou Google Calendar
- Volume relevante de mensagens de pacientes
- Processo de agendamento manual ou semi-manual
- Interesse em automacao administrativa com IA
- Disposicao para acompanhar metricas de conversao

CTAs:

- Quero participar do Programa Fundador
- Solicitar auditoria de gargalos

### FAQ

Perguntas e respostas:

- O ClinicCortex ja e um SaaS completo?  
  A primeira versao e um MVP operacional focado em agendamento com IA e integracao com Google Calendar. O produto esta evoluindo para um SaaS completo de inteligencia operacional para clinicas.

- O agente substitui a recepcao?  
  Nao. Ele reduz tarefas repetitivas e encaminha casos complexos para humanos. A recepcao continua focada em acolhimento, excecoes e atendimento de alto valor.

- O agente responde perguntas medicas?  
  Nao. O ClinicCortex atua na esfera administrativa: agendamento, remarcacao, confirmacao, instrucoes e duvidas operacionais.

- Preciso trocar meu sistema atual?  
  Na primeira fase, nao. O MVP comeca com integracao ao Google Calendar e configuracao assistida do contexto da clinica.

- Como o agente aprende as regras da clinica?  
  Atraves de uma base contextual configurada com informacoes administrativas, horarios, profissionais, convenios, procedimentos, politicas e orientacoes da clinica.

- O que acontece quando o agente nao sabe responder?  
  Ele escalona a conversa para atendimento humano, mantendo o historico da interacao.

- Como a clinica mede o retorno?  
  Por consultas agendadas, tempo de resposta, taxa de conversao, reducao de intervencao humana e receita potencial recuperada.

### CTA final

Headline:

- Sua clinica nao precisa de mais mensagens. Precisa de mais consultas marcadas.

Texto de apoio:

- Participe da primeira fase do ClinicCortex e veja como um agente operacional de IA pode transformar conversas em agenda cheia.

CTAs:

- Entrar no Programa Fundador
- Ver demonstracao operacional

Microcopy:

- Implantacao inicial assistida - Foco em agendamento - Evolucao para SaaS operacional

### Footer

Marca:

- ClinicCortex

Descricao:

- Agente operacional de IA para clinicas em evolucao para o CortexOS.

Links:

- Produto
- Roadmap
- Seguranca
- Programa Fundador
- Contato

Legal:

- Privacidade
- Termos

Disclaimer:

- ClinicCortex atua em processos administrativos e nao substitui profissionais de saude.

Copyright:

- 2026 ClinicCortex. Todos os direitos reservados.

## 5. Analise de posicionamento e mensagem

### Promessa central

"Transformar conversas em consultas agendadas" e a promessa principal. Ela e concreta, operacional e mensuravel. A pagina evita uma promessa ampla de IA generica e ancora o produto em um output de negocio: consulta marcada.

### Categoria sugerida

A categoria que a landing tenta criar e "Agente Operacional de IA para clinicas", diferente de:

- chatbot
- assistente virtual
- automacao de WhatsApp
- CRM simples
- ferramenta de agenda

### Diferenciador semantico

O texto usa repetidamente verbos de execucao:

- entende
- consulta
- verifica
- executa
- agenda
- confirma
- registra
- mede
- escalona

Isso sustenta a diferenca entre "conversar" e "operar".

### Narrativa de produto

A pagina apresenta o MVP como primeiro modulo de um produto maior. Isso cria uma narrativa de plataforma:

- Hoje: agenda inteligente.
- Proximo: recepcao inteligente.
- Depois: metricas.
- Em seguida: SaaS operacional.
- Visao: CortexOS.

Esse framing ajuda a vender para clinicas fundadoras que querem participar da evolucao do produto, mas tambem exige cuidado para nao parecer cedo demais para clientes que procuram uma solucao pronta.

## 6. Sistema visual

### Paleta

Cores declaradas em `app/globals.css`:

- Verde principal: `#23D972`
- Verde escuro/base: `#012611`
- Emerald secundario: `#0D9B4E`
- Background: `oklch(0.08 0.015 150)`
- Card: `oklch(0.12 0.02 150)`
- Muted: `oklch(0.2 0.015 150)`
- Muted foreground: `oklch(0.65 0 0)`
- Border: `oklch(0.25 0.02 150)`

Leitura visual:

- Interface predominantemente escura.
- Verde neon como cor de acao, sucesso e inteligencia operacional.
- Branco para hierarquia principal.
- Cinza claro para explicacoes.
- Vermelho/destructive apenas na comparacao negativa de chatbots.

### Tipografia

Fonte principal:

- Inter via `next/font/google`.

Escala visual:

- H1: `text-4xl sm:text-5xl lg:text-6xl`, bold, tracking-tight.
- H2: `text-3xl sm:text-4xl lg:text-5xl`, bold, tracking-tight.
- Texto de apoio: `text-lg`, `text-muted-foreground`.
- Cards: titulos `text-lg` ou `text-xl`, descricoes `text-sm` ou base.

Tom tipografico:

- Pesado, claro e direto.
- Boa legibilidade em fundo escuro.
- Enfase visual sempre no trecho em verde.

### Layout

Padroes recorrentes:

- Container maximo `max-w-7xl`.
- Secoes altas com `py-24 lg:py-32`.
- Grids responsivos.
- Cards com vidro fosco.
- Navbar fixa com blur ao rolar.
- Hero em duas colunas: copy a esquerda, visual 3D a direita.
- Secoes centrais de explicacao com heading e subtitulo.
- Timeline alternada em "Como funciona".
- Tabela comparativa em duas colunas.
- Roadmap em cinco cards horizontais no desktop.

### Componentes visuais recorrentes

- Glass cards: cards translucidios com `backdrop-filter: blur(20px)` e borda branca baixa.
- Glow verde: `box-shadow` verde suave e `text-shadow` em headlines.
- Gradiente mesh: tres radiais verdes em diferentes posicoes.
- Badges em pílula: fundo verde baixo, borda verde baixa e texto verde.
- Iconografia lucide: linhas simples, tecnica, coerente com produto SaaS.
- Motion: entrada por opacidade/translacao, escalas leves e stagger em cards.

### Animações

Biblioteca:

- Framer Motion.

Padroes:

- Hero entra com `opacity` e `y: 20`.
- Cards entram com `staggerChildren`.
- Cards flutuantes usam `animate-float`.
- Scroll indicator anima verticalmente.
- Demo usa `AnimatePresence` para mensagens e status.
- NeuralSphere usa Three.js com rotacao continua.

## 7. Referencias visuais internas

### Screenshots gerados

Diretorio:

- `C:\Users\Usuário\Desktop\cliniccortex_v1\reports\landing-research\sections`

Arquivos:

- `01-hero.png`
- `02-problema.png`
- `03-proposta-valor.png`
- `04-como-funciona.png`
- `05-mvp.png`
- `06-demo.png`
- `07-comparacao.png`
- `08-seguranca.png`
- `09-roadmap.png`
- `10-metricas.png`
- `11-programa-fundador.png`
- `12-faq.png`
- `13-cta-final.png`
- `14-footer.png`

### Hero

Referencia visual:

- Orb/neural sphere 3D com particulas, aneis orbitais e nos de dados.
- Cards flutuantes com status do processo.
- Grid sutil no fundo.
- Headline grande com glow verde em "consultas agendadas".

Arquivo:

- `reports/landing-research/sections/01-hero.png`

### Problema

Referencia visual:

- Composicao editorial centrada.
- Dor principal em headline de alto contraste.
- Cards de dores com icones verdes.
- Fundo escuro com glow radial superior.

Arquivo:

- `reports/landing-research/sections/02-problema.png`

### Proposta de valor

Referencia visual:

- Formula horizontal no desktop: blocos + icones + sinais de soma/igual.
- Resultado destacado em card com borda e brilho verde.
- Quote central em glass card.

Arquivo:

- `reports/landing-research/sections/03-proposta-valor.png`

### Como funciona

Referencia visual:

- Timeline vertical.
- Numeracao em circulos monospace.
- Cards alternados no desktop.
- Sequencia operacional de 10 etapas.

Arquivo:

- `reports/landing-research/sections/04-como-funciona.png`

### MVP

Referencia visual:

- Grid de 8 funcionalidades.
- Padrao de card SaaS escuro com icone verde.
- Badge "MVP Operacional" com ponto pulsante.

Arquivo:

- `reports/landing-research/sections/05-mvp.png`

### Demonstracao

Referencia visual:

- Chat simulado a esquerda.
- Calendario tipo dashboard a direita.
- Status cards operacionais abaixo.
- Mensagem do paciente em verde solido.
- Mensagem do agente em bloco escuro.
- Evento criado no calendario em verde.

Arquivo:

- `reports/landing-research/sections/06-demo.png`

### Comparacao

Referencia visual:

- Tabela de duas colunas.
- Coluna negativa com icone X vermelho.
- Coluna ClinicCortex com check verde.
- Fundo verde extremamente sutil na coluna positiva.

Arquivo:

- `reports/landing-research/sections/07-comparacao.png`

### Seguranca

Referencia visual:

- Layout split: texto/lista de controles a esquerda; cards de quote a direita.
- Badge com icone Shield.
- Lista de garantias com icones pequenos.
- Quote com glow verde sutil.

Arquivo:

- `reports/landing-research/sections/08-seguranca.png`

### Roadmap

Referencia visual:

- Cinco cards de fase.
- Conexao horizontal sutil.
- Diferenca de status por opacidade e cor:
  - Atual: verde forte.
  - Proximo: verde moderado.
  - Roadmap/Visao: cinza e baixa opacidade.

Arquivo:

- `reports/landing-research/sections/09-roadmap.png`

### Metricas

Referencia visual:

- Grid de cards com numeros grandes em verde.
- KPI-first, com descricao abaixo.
- Disclaimer pequeno.

Arquivo:

- `reports/landing-research/sections/10-metricas.png`

### Programa Fundador

Referencia visual:

- Dois cards lado a lado: beneficios e criterios.
- Beneficios em verde, criterios em cinza.
- CTAs centralizados.
- Comunica selecao/implantacao assistida.

Arquivo:

- `reports/landing-research/sections/11-programa-fundador.png`

### FAQ

Referencia visual:

- Accordion dentro de glass card.
- Headline simples.
- Foco em objecoes comerciais e de seguranca.

Arquivo:

- `reports/landing-research/sections/12-faq.png`

### CTA final

Referencia visual:

- Composicao centrada, forte glow radial.
- Headline de fechamento com contraste entre "mensagens" e "consultas marcadas".
- Dois botoes.

Arquivo:

- `reports/landing-research/sections/13-cta-final.png`

### Footer

Referencia visual:

- Rodape escuro discreto.
- Marca, links, legal e disclaimer.
- Mantem linguagem minimalista.

Arquivo:

- `reports/landing-research/sections/14-footer.png`

## 8. Assets publicos

Arquivos em `public/`:

| Arquivo | Bytes | Observacao |
| --- | ---: | --- |
| `apple-icon.png` | 2626 | Icone app/Apple |
| `icon-dark-32x32.png` | 585 | Icone escuro 32x32 |
| `icon-light-32x32.png` | 566 | Icone claro 32x32 |
| `icon.svg` | 1304 | Icone vetorial |
| `placeholder-logo.png` | 568 | Placeholder |
| `placeholder-logo.svg` | 3208 | Placeholder |
| `placeholder-user.jpg` | 1635 | Placeholder usuario |
| `placeholder.jpg` | 1064 | Placeholder imagem |
| `placeholder.svg` | 3253 | Placeholder |

Observacao: a landing em si depende mais de iconografia, CSS, Three.js e componentes renderizados do que de imagens bitmap reais.

## 9. Iconografia

Biblioteca:

- `lucide-react`

Icones usados por area:

- Marca/nav: simbolo SVG customizado tipo alvo/orbita.
- Hero: MessageSquare, Brain, Calendar, CheckCircle2, ArrowRight.
- Problema: Clock, CalendarX, MessageCircleX, AlertTriangle, BarChart3.
- Proposta: Brain, Database, Calendar, CheckCircle2, Plus, Equal, ArrowRight.
- Como funciona: MessageSquare, ClipboardList, Database, Calendar, Clock, UserCheck, CalendarCheck, Send, FileText, Users.
- MVP: Bot, Calendar, Database, RefreshCw, CheckCircle2, Users, FileText, Wrench.
- Demo: Database, CheckCircle2, Calendar, Send, Bot, User.
- Comparacao: X, Check.
- Seguranca: Shield, Eye, FileCheck, Users, Lock, Settings, FileText.
- Roadmap: Calendar, Headphones, BarChart3, Settings, Layers.
- Metricas: CalendarCheck, Clock, TrendingUp, CalendarX2, Users, DollarSign.
- Programa Fundador: Rocket, Wrench, Users, Zap, MessageSquare, Star, Building2, Calendar, MessageCircle, ClipboardList, Brain, BarChart3, ArrowRight.

## 10. Referencias de interface e estilo

A linguagem visual remete a:

- SaaS B2B tecnico de alta confianca.
- Dashboards operacionais de automacao.
- Interfaces de IA com "neural core", particulas e glow.
- Produtos de seguranca/conformidade com tema escuro e acento verde.
- Ferramentas de atendimento/agenda com simulacao de chat + calendario.

Elementos de referencia:

- "AI agent operating console": esfera neural, orbitas, particulas, status cards.
- "Operational dashboard": metricas, calendario, etapas e registros.
- "Healthcare admin SaaS": copy focada em agenda, recepcao, convenios, preparos, no-show e intervencao humana.
- "Founder program landing": CTA para acesso antecipado, implantacao assistida e influencia no roadmap.

## 11. Analise de conversao

### Pontos fortes

- Promessa concreta: consulta agendada.
- Diferenciacao clara contra chatbot comum.
- Demo visual tangivel com chat e calendario.
- Risco medico bem delimitado: nao diagnostica, nao sugere tratamento.
- Programa Fundador bem alinhado ao estagio de MVP.
- Roadmap mostra visao de plataforma sem esconder que o produto comeca pela agenda.

### Possiveis friccoes

- CTAs nao parecem conectados a formulario, agenda externa ou contato real no codigo atual.
- Muitos links do footer usam `href="#"`.
- "Google Calendar" aparece como integracao central; se a clinica usa outro sistema, pode gerar duvida.
- Valores de metricas sao ilustrativos, mas podem parecer reais se o usuario nao notar o disclaimer.
- A expressao "RAG" pode ser tecnica demais para parte do publico gestor/operacional de clinicas.

### Melhorias sugeridas

1. Ligar CTAs a uma acao real: formulario, WhatsApp, calendario de demo ou modal de contato.
2. Reforcar uma frase simples para RAG: "base de conhecimento da sua clinica".
3. Explicitar que o Google Calendar e a primeira integracao, nao necessariamente a unica visao futura.
4. Trocar metricas ilustrativas por um mockup rotulado como "exemplo de dashboard" ou adicionar "dados simulados" proximo aos KPIs.
5. Criar uma secao curta de "o que acontece na implantacao" com prazo, insumos necessarios e resultado esperado.
6. Adicionar prova/validacao assim que existir: piloto, depoimento, caso simulado realista, prints anonimizados ou lista de hipoteses validadas.

## 12. Analise de coerencia produto-design

A pagina e coerente porque:

- O verde aparece sempre ligado a status positivo, acao executada e caminho ideal.
- O fundo escuro e os cards de vidro comunicam produto tecnico e premium.
- A sphere 3D sugere inteligencia distribuida, contexto e processamento.
- O calendario torna o output verificavel.
- A comparacao reduz ambiguidade sobre a categoria.
- A seguranca limita expectativas e protege contra interpretacao medica indevida.

O maior ponto de atencao e o equilibrio entre sofisticacao visual e clareza comercial. A pagina e muito boa para apresentar visao e produto em fase fundadora; para aquisicao direta, precisa de uma acao de conversao funcional e talvez mais prova concreta.

## 13. Checklist de conteudo por objetivo

Objetivo: explicar problema  
Status: forte. A secao de problema e clara e diretamente ligada a perda de conversao.

Objetivo: explicar produto  
Status: forte. A formula e o fluxo de 10 etapas explicam o funcionamento.

Objetivo: demonstrar produto  
Status: forte visualmente. A demo de chat + calendario e o ponto mais tangivel.

Objetivo: criar diferenciacao  
Status: forte. A tabela contra chatbots e direta.

Objetivo: reduzir risco  
Status: bom. A secao de seguranca cobre escopo administrativo e rastreabilidade.

Objetivo: converter  
Status: incompleto no codigo atual. Ha CTAs, mas sem destino real.

Objetivo: SEO/metadata  
Status: basico. Title, description, keywords, OpenGraph e Twitter existem.

## 14. Inventario de CTAs

CTAs primarios:

- Entrar no Programa Fundador
- Solicitar demonstracao operacional
- Quero participar do Programa Fundador

CTAs secundarios:

- Entrar na lista de clinicas fundadoras
- Solicitar auditoria de gargalos
- Ver demonstracao operacional

Observacao: no codigo atual, os botoes nao possuem handlers, links ou formularios associados.

## 15. Inventario tecnico relevante

Framework:

- Next.js 16.2.4

UI:

- React 19
- Tailwind CSS 4
- Radix UI
- shadcn-style components
- lucide-react

Motion/visual:

- Framer Motion
- Three.js
- @react-three/fiber
- @react-three/drei
- FullCalendar

Container:

- Imagem Docker: `cliniccortex-v1-landing:latest`
- Container ativo: `cliniccortex-v1-landing`
- Porta: `3000`

## 16. Conclusao

A landing do ClinicCortex esta estruturada como uma pagina de MVP premium para clinicas fundadoras. O conjunto texto-design-produto e consistente: ela posiciona o produto como agente operacional, prova visualmente o caminho "mensagem -> contexto -> agenda -> consulta" e protege a proposta com uma camada de seguranca e conformidade.

O principal trabalho pendente nao e visual nem narrativo; e de conversao e operacionalizacao. A pagina precisa transformar seus CTAs em fluxo real de captura de lead/demo e, quando houver dados ou pilotos, substituir parte dos exemplos ilustrativos por evidencia de mercado.
