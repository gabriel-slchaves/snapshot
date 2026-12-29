# MedCortex Repository Audit

Auditoria técnica pré-SDLC — 20/09/2026 — somente observação e documentação.

## 1. Executive summary

**O estado atual ainda não constitui uma baseline técnica reproduzível e funcional para aprovação formal.** A arquitetura principal é identificável e há controles úteis e testes substanciais, mas implementação, contratos, testes e documentação representam estágios diferentes do produto. A intervenção mais urgente é reconciliar esses estágios, antes de remover código.

O sistema real é um monólito modular NestJS/Express com SPA React/Vite, PostgreSQL acessado por pg, autenticação própria, integração Meta/Evolution, cobrança Asaas e infraestrutura Redis/BullMQ. Não é Next.js. Não há Supabase Auth, SDK Supabase, Edge Functions Supabase nem acesso do navegador ao banco no código ativo identificado. Existe implantação temporária Vercel com PostgreSQL hospedado e outra implantação em VPS/Docker/Nginx.

Principais conclusões:

- O adaptador clínico não implementa operações chamadas por rotas ativas e não satisfaz o contrato de exclusão de serviços. As novas regras de agendamento existem, mas a API continua usando CRUD direto.
- Frontend e API falham no typecheck. A execução controlada de 48 arquivos de testes resultou em **370 testes: 336 aprovados, 34 reprovados**, em três arquivos.
- Há alteração de perfil global de usuário a partir da administração de um tenant, logs de erros sem filtragem suficiente, validação TLS do PostgreSQL desabilitada e fragilidades de integração do rate limit.
- Os dois workflows de edge podem escrever na mesma borda que serve homologação e produção.
- A consulta pública de vulnerabilidades encontrou **27 nomes de pacotes com alertas**, em 786 nomes examinados no lockfile. Os 126 registros retornados não são 126 vulnerabilidades comprovadamente exploráveis no produto.
- O grafo encontra **49 arquivos de source fora do fechamento dos entrypoints selecionados**, incluindo componentes de biblioteca e código necessário à implementação futura. A maioria requer investigação, não remoção.
- O Git ainda não representa o estado auditado: 112 arquivos modificados, duas exclusões e 116 arquivos não rastreados já existiam ao início.

O volume de dívida é significativo e distribuído: o registro da seção 20 agrupa 25 frentes, com dependências entre segurança, persistência, onboarding, build e testes. Há aproximadamente 49,5 mil linhas de source de aplicação, excluindo testes, e 61,7 mil linhas de TS/JS/SQL incluindo testes e scripts. Essas medidas indicam extensão, não qualidade nem uma estimativa automática de esforço.

**Prontidão:** material suficiente para iniciar remediação governada e fechar requisitos; insuficiente para afirmar build limpo, fluxos críticos completos, isolamento plenamente validado e operação reproduzível. Não se atribui nota arbitrária.

### Escopo, snapshot e limites da evidência

- Diretório auditado: C:/Users/User/Desktop/napse/MedCortex.
- Branch inicial: main. HEAD: 38251eb460208caec9c381754a12f0790569dbd4.
- 400 caminhos no índice; 514 arquivos existentes não ignorados, somando os novos e descontando duas exclusões locais. Dependências e caches foram inventariados como artefatos, sem tratar seu código como código autoral do produto.
- Reconhecimento integral por inventário Git/filesystem, hashes, grafo AST TypeScript, buscas em source/configuração/scripts/documentos, inspeção de SQL e leitura direcionada dos caminhos críticos. Isso não significa revisão manual linha a linha de todas as dependências instaladas.
- Foram considerados imports/exports, aliases, imports dinâmicos literais, DI Nest, rotas, convenções de testes, scripts compilados, SQL descoberto por diretório, Docker, Vercel, CI e cron operacional.
- Não foram executados deploy, migrations, seeds, chamadas de provedores, testes que alteram banco nem limpeza. Builds completos não foram executados para evitar emissão/substituição de artefatos e porque já há falhas de compilação verificadas.
- Não houve acesso a catálogo de banco vivo, permissões de roles, contas de provedores, recursos Vercel/VPS, estado remoto de branch protection ou métricas de uso. Referências externas podem ter consumidores não visíveis.
- As verificações locais usaram Node 24.18.0 instalado; o projeto declara Node 22.23.1. Repetir os gates no runtime declarado faz parte da remediação.
- Apenas este relatório e CLEANUP_MANIFEST.md são entregáveis gravados pela auditoria.
- Verificação final por SHA-256: os 514 arquivos originais mantiveram conteúdo idêntico ao snapshot; HEAD inalterado; somente os dois documentos foram adicionados.

### Confiança e decisões

HIGH: declaração/caminho reproduzível no código ou teste executado. MEDIUM: inferência consistente cuja exposição depende de configuração/consumidor externo. LOW: hipótese ainda sem evidência operacional.

Em cada classificação distinguem-se existência, participação na execução, necessidade atual/futura e adequação arquitetural. “Registrado no módulo”, “importado”, “instanciado”, “método chamado” e “habilitado por capability” são estados diferentes.

Ações: KEEP; KEEP + IMPROVE; CONSOLIDATE; MOVE; DEPRECATE; INVESTIGATE; SAFE TO DELETE; SECURITY ISSUE. Severidade descreve consequência; prioridade considera impacto, probabilidade e dependências futuras. Nenhuma classificação autoriza executar uma remoção.

## 2. Repository Map

| Área | Arquivos não ignorados | Responsabilidade e ação |
|---|---:|---|
| apps/medcortex-web | 182 | SPA, páginas, hooks, clientes HTTP, tema, primitivas, assets e E2E. KEEP + IMPROVE |
| apps/medcortex-api | 189 | Nest, domínio/aplicação/adapters, workers, migrations e testes. KEEP + IMPROVE |
| packages/cortexos-contracts | 12 | Eventos vertical→NAF, capabilities, áreas clínicas e onboarding compartilhados. KEEP |
| api | 1 | Adaptador de entrada Vercel para API compilada. KEEP enquanto Vercel existir |
| deploy | 17 | Compose canônico Hostinger e edge Nginx/Certbot. KEEP + IMPROVE |
| infra | 30 | Ansible, contratos de env, scripts de backup/restore, runbooks, placeholders Terraform. KEEP + IMPROVE / INVESTIGATE |
| docker | 2 | Nginx interno da imagem web e certificados locais documentados. KEEP |
| .github | 7 | CI, quatro deploys, CODEOWNERS e template de PR. KEEP + IMPROVE |
| scripts | 6 | Verificadores de isolamento, segurança, auditoria, deployment, agendamento e restore. KEEP |
| docs | 17 | Produto, arquitetura, decisões, governança, histórico e setup. KEEP + IMPROVE |
| openspec | 19 | Duas changes com propostas, designs, tarefas e especificações. KEEP |
| .agent / .codex | 8 / 4 | Skills e workflows OpenSpec para ferramentas distintas. KEEP / INVESTIGATE duplicação |
| .napse | 1 | Registro histórico de progresso de agentes. KEEP + IMPROVE |
| Raiz | demais | Manifest, lockfile, workspace, Dockerfile, wrappers Compose, README e regras de ignore |

Não existem manifests próprios nas duas apps. O manifest raiz agrega dependências de web, API e ferramentas; cortexos-contracts é o único package interno com manifest próprio. Portanto a configuração parece um monorepo, mas a fronteira de instalação das apps não está isolada.

Artefatos locais ignorados: node_modules, .pnpm-store, .vercel, .local-logs, builds, playwright-report, test-results, três .env e um bundle Git de aproximadamente 15,6 MB. Também existem diretórios vazios chamados tsconfig.json, tsconfig.node.json e vite.config.ts na raiz; não são arquivos de configuração.

## 3. Runtime Map e entrypoints reais

| Entrada | Caminho encadeado | Condição / observação |
|---|---|---|
| Web | apps/medcortex-web/index.html:42 → src/main.tsx → App.tsx | QueryClientProvider, ThemeProvider, AuthProvider, router Wouter |
| HTTP persistente | package.json api:start → API src/index.ts → main.ts → http-app.ts → AppModule | Compila para dist; exige configuração de banco |
| HTTP Vercel | vercel.json → api/[...path].js:1 → dist/vercel.js → createHttpApp | Retira prefixo /api; Nest reaproveitado por instância |
| Workers | package.json api:worker → src/worker.main.ts → WorkerModule → WorkerRuntimeService | Seleção de processadores por WORKER_ROLE; requer Redis conforme configuração |
| Migrations | api:migrate → dist/modules/persistence/postgres/migrate.js | Lê todos os .sql ordenados; não são órfãos por ausência de imports |
| Seeds | api:seed → seed.js → applySqlFiles("seeds") | Entrada administrativa/CI; não executar contra produção por analogia |
| Webhooks | Controllers WhatsApp/Webhooks → serviços e adapters | Chamados por provedores; presença de consumidor no frontend não é requisito |
| Jobs PostgreSQL WhatsApp | ingestão → tabelas de eventos/jobs → processamento no serviço HTTP ou drains | Não equivalem aos workers BullMQ homônimos |
| Backup/restore | infra/scripts/postgres + seis verificadores em scripts | Operação via runbooks; agendamento externo não confirmado |
| Renovação TLS | role Ansible nginx → cron Certbot | Entrada operacional por convenção |
| CI/deploy | .github/workflows, Dockerfiles, Compose, Ansible | Entradas fora do grafo TS; possuem consumidores indiretos |

Runtime declarado: Node 22.23.1 / pnpm 10.34.0; React 19, Vite 7, Tailwind 4, Wouter; Nest 11/Express; TS 5.6.3; pg/PostgreSQL, BullMQ/ioredis; Zod e React Query. O alias @ aponta para apps/medcortex-web/src. API usa NodeNext e extensões .js nos imports TS, intencionalmente.

## 4. Dependency Graph

O levantamento AST analisou 358 arquivos TS/TSX/JS/MJS de código/configuração/testes e registrou 846 relações internas de import/export. O fechamento conservador de seis raízes abrange 243 arquivos, incluindo dependências de tipos.

| Raiz | Arquivos no fechamento, incluindo a raiz |
|---|---:|
| Web main.tsx | 109 |
| API index.ts | 121 |
| Worker worker.main.ts | 57 |
| Vercel vercel.ts | 120 |
| migrate.ts | 2 |
| seed.ts | 3 |

Os números se sobrepõem. Um fechamento estático não prova execução de cada função. Foram encontradas nove referências a dist em scripts/entrada Vercel; são dependências de build documentadas, não imports quebrados por definição. Não foram encontrados imports dinâmicos não literais nem ciclos de imports TS/JS no grafo analisado. Isso não exclui ciclos de negócio, rede ou DI por tokens.

O package de contratos é resolvido a partir de seus exports em dist e mapeado ao source correspondente para análise. Os 49 candidatos fora do fechamento estão discriminados no apêndice A. Configurações, assets, migrations, testes e documentação têm critérios próprios.

## 5. Architecture Map

~~~mermaid
flowchart TD
  UI["SPA React / páginas / formulários"] --> Hooks["Hooks + React Query"]
  Hooks --> Clients["Clientes HTTP por domínio"]
  Clients --> HTTP["Nest controllers + sessão/CSRF + capabilities"]
  HTTP --> Clinical["CRUD clínico via ClinicOperationsPort"]
  HTTP --> Services["Auth / Team / Billing / WhatsApp"]
  Clinical --> PgAdapter["Adapters PostgreSQL"]
  Services --> PgAdapter
  PgAdapter --> PG[("PostgreSQL")]
  Services --> Providers["Meta / Evolution / Asaas / Gemini / SMTP"]
  HTTP --> Queue["QueuePublisher / BullMQ"]
  Queue --> Redis[("Redis")]
  Redis --> Worker["WorkerRuntime / processadores"]
  Tools["AgentToolService / SchedulingUseCases"] -. "binding incompleto" .-> PgAdapter
  Outbox["OutboxService registrado, sem emissor de negócio encontrado"] -.-> PG
~~~

O desenho real é híbrido: há ports/adapters, serviços de aplicação e políticas puras, mas controllers também orquestram auditoria e usam o port de persistência diretamente. A UI contém transformação de dados, regras de horários, cálculos de indicadores e partes das validações. Não há camada de aplicação uniforme; introduzir uma arquitetura nova inteira não é necessário para corrigir os bloqueadores.

Fluxos principais:

1. **Sessão:** formulário → authApi → AuthController → IdentityAccessPort/PostgresIdentityAccessAdapter → users/credentials/sessions → cookies de sessão e CSRF. Sessão não é Supabase nem JWT do frontend.
2. **Tenant:** sessão identifica usuário → membership em clinic_members valida clinicId → consultas por clinic_id. Privilégios de gestão são verificados para perfil/serviços/equipe. Pacientes e agenda usam associação à clínica.
3. **Onboarding:** estado compartilhado e endpoint de transição foram introduzidos; o adaptador não implementa transitionOnboarding. O passo de cobrança também conserva PATCH legado proibido.
4. **Agenda atual:** Agenda/useAppointments → ClinicOperationsController → CRUD direto. professional_member_id e timezone não são persistidos pelas allowlists atuais; SchedulingUseCases não é o caminho do controller.
5. **Mensageria:** webhook autenticado → conexão derivada de identificadores do provedor → evento PostgreSQL → mensagem/job → processamento do serviço WhatsApp. BullMQ possui processadores com nomes semelhantes, mas vários são placeholders.
6. **Cobrança:** cliente web → serviço Billing → Asaas + projeção PostgreSQL; webhook → evento/queue → processador de billing. Disponibilidade depende de capability/configuração.
7. **NAF:** contrato e tabela outbox existem; não foi encontrado chamador de registrarEvento nem consumidor de entrega. Fundação planejada, sem fluxo operacional completo.

Capabilities: ai_agent, finance, google_oauth e google_calendar_sync têm implemented:false em capability.service.ts. Chat tem implemented:true, mas a página é um shell com envio desabilitado e ChatModule vazio. A configuração histórica WHATSAPP_ENABLE_AGENT existe em outro caminho; mapear explicitamente sua relação com capabilities antes de habilitar agentes.

## 6. Dead / Legacy / Orphan files

| ID | Arquivo ou conjunto | Categoria | Evidência | Confiança | Risco de remoção | Recomendação |
|---|---|---|---|---|---|---|
| O-001 | web/src/assets/medcortex-logo.png | REDUNDANT / ORPHAN | Hash idêntico a logo.png; apenas logo.png tem consumidores; sem loader de diretório identificado | HIGH | LOW | SAFE TO DELETE, candidato sujeito ao manifesto; preservar logo.png |
| O-002 | web/src/pages/Reports.tsx | LEGACY / ORPHAN | App.tsx redireciona /relatorios para /financeiro; Reports só renderiza placeholder, sem consumidor | HIGH uso; MEDIUM necessidade | LOW runtime / MEDIUM produto | INVESTIGATE destino funcional; não confundir arquivo com obrigação de relatórios |
| O-003 | web/src/components/sections/IntegrationsSection.tsx e ThemeFloatingSwitcher.tsx | ORPHAN / LEGACY | Sem caminho pelo main; tema ativo é gerido por ThemeContext e ThemeSelector | HIGH | MEDIUM | DEPRECATE após decisão de landing/tema |
| O-004 | web/src/components/three/EcosystemOrbit.tsx e TechSphere.tsx | ORPHAN / EXPERIMENT | Sem consumidor detectado; únicos imports de three | HIGH | MEDIUM visual | INVESTIGATE intenção; considerar junto da dependência |
| O-005 | 40 primitives em web/src/components/ui e hooks/useMobile.tsx | ORPHAN, biblioteca preservada | Fora do fechamento; há dependências entre primitives; components.json representa tooling UI | HIGH grafo; MEDIUM necessidade | MEDIUM | INVESTIGATE por família; lista exata no apêndice A |
| O-006 | API common/config/config.module.ts | ORPHAN / REDUNDANT | Token CORTEXOS_API_CONFIG não consumido; módulos importam config diretamente | HIGH | LOW–MEDIUM | DEPRECATE ou adotar injeção depois de decisão; não criar migração por estética |
| O-007 | API modules/cache/cache.keys.ts | ORPHAN | buildCacheKey sem consumidores; cache real ainda existe | HIGH | LOW | INVESTIGATE contrato de chaves; não remover CacheModule por associação |
| O-008 | API clinic-operations/domain/onboarding-state.ts | UNUSED em runtime / necessário | Consumido por teste; adapter não implementa transição requerida | HIGH | HIGH | KEEP + IMPROVE; integrar à persistência; nunca classificar como descartável |
| O-009 | API modules/eventos e SQL 0003 | FOUNDATION / parcialmente ligado | Módulo registrado; métodos não chamados; worker explicitamente futuro | HIGH | HIGH | KEEP; documentar lacuna de emissão/entrega |
| O-010 | API ai-agent/application e scheduling.use-cases | FOUNDATION / registrado sem consumidor de comando | AgentToolService registrado/exportado; sem chamada produtiva encontrada; binding do port incompleto | HIGH | HIGH | KEEP + IMPROVE, com escopo funcional explícito |
| O-011 | assets/cliniccortex-logo.png e cliniccortex-logo-img.png | LEGACY / ORPHAN | Sem referência nominal; hashes diferentes dos assets atuais | MEDIUM | MEDIUM histórico | INVESTIGATE preservação de marca |
| O-012 | infra/terraform/**/README.md | EXPERIMENT / reservado | Placeholders explícitos; não há .tf | HIGH existência; LOW necessidade | LOW operacional | INVESTIGATE, backlog de infraestrutura |
| O-013 | wrappers Compose homolog/production/staging | REDUNDANT de conveniência | Incluem Compose canônico; podem ser chamados manualmente | MEDIUM | MEDIUM | KEEP / INVESTIGATE consumidores externos |
| O-014 | api/[...path].js, vercel.json | Entrada ativa por configuração | Vercel build/rewrite e documentação temporária | HIGH | HIGH | KEEP; DEPRECATE apenas ao aposentar o ambiente |
| O-015 | dist, caches, logs, resultados e bundle Git locais | GENERATED / BACKUP | Ignorados pelo Git; alguns usados em operação local | HIGH existência; LOW necessidade | MEDIUM | INVESTIGATE retenção local; não são limpeza de source |
| O-016 | diretórios raiz com nomes de tsconfig/vite.config | OBSOLETE CONFIG aparente | São diretórios vazios, não rastreados; interferem na descoberta Vitest local | HIGH | LOW após confirmar proprietário | INVESTIGATE; não fazem parte do checkout versionado |
| O-017 | ideas.md e documentos históricos | EXPERIMENT documental / LEGACY | Brainstorm e snapshots identificados por contexto/data | HIGH | MEDIUM rastreabilidade | KEEP histórico ou arquivar futuramente por política |

Nas linhas acima, web significa apps/medcortex-web e API significa apps/medcortex-api. Não foi encontrado arquivo de source cujo nome backup/old/copy sozinho justificasse descarte. SAFE TO DELETE foi reservado ao duplicado binário O-001.

## 7. Duplication Report

| ID | Arquivos / evidência | Tipo e responsabilidade | Impacto | Recomendação |
|---|---|---|---|---|
| D-001 | web/src/lib/authApi.ts:35, billingApi.ts:218, clinicOperationsApi.ts:8, teamApi.ts:111, whatsappApi.ts:138 | Semântica: fetch, credenciais, envelope, erros, CSRF | Correções precisam ser replicadas; contratos variam | CONSOLIDATE transporte HTTP, preservando política por domínio. HIGH |
| D-002 | web/src/pages/Services.tsx:61 e onboarding/Step5Services.tsx:100; Step6AiConfig.tsx:245 | UI/business/validation: edição e apresentação de serviços/preços | Onboarding e gestão divergem ao evoluir regras | CONSOLIDATE formulário/normalização após paridade de comportamento. HIGH |
| D-003 | pages/Billing.tsx:31, hooks/useSettingsPageData.ts:174, useOnboardingBillingStepData.ts:104, components/billing/BillingScreen.tsx:55 | Literal/semântica: data curta; Settings.tsx:97 e BillingScreen.tsx:35 também formatam plano | Tratamento distinto de null/timezone e repetição | CONSOLIDATE funções com semântica definida, sem unificar todo componente. HIGH |
| D-004 | pages/Patients.tsx:52, components/billing/BillingCardForm.tsx:59; Step2ClinicLocation.tsx:58 e Step6AiConfig.tsx:296 | Utilities: telefone/CEP; funções têm entradas e objetivos diferentes | Máscaras e validação podem divergir | CONSOLIDATE apenas contratos equivalentes; apresentação não substitui validação. MEDIUM |
| D-005 | hooks/useAppointments.ts:31, useDashboardOverview.ts:57, usePatientsDirectory.ts:27; API schemas/ports | Types/Data Access: representações de Appointment | Record<string,unknown>/casts ocultam drift | CONSOLIDATE DTO de transporte; preservar view models locais. HIGH |
| D-006 | web/src/lib/billingApi.ts:116 e API billing/domain/billing.types.ts:128 | Types: ClinicEntitlements e modelos de cobrança duplicados | Mudanças no backend não invalidam automaticamente frontend | Contratos compartilhados versionados e schemas inferidos. HIGH |
| D-007 | API auth/clinicAccess.ts:3 e identity-access/domain/identity-access.port.ts:4 | Types/auth: membership; adapters cookie→Bearer em WhatsApp | Mais de uma representação e caminho de autenticação | Fonte de verdade no contrato de identidade, adaptadores explícitos. HIGH |
| D-008 | API webhooks/http/webhooks.controller.ts:19/:65 e whatsapp/http/whatsapp.controller.ts:86/:218 | Literal/API: raw body, assinatura e POST Meta | Dois endpoints da mesma ingestão; drift de envelope/auditoria | CONSOLIDATE handler interno; preservar aliases até verificar painel Meta. HIGH |
| D-009 | API workers/processors/* versus whatsapp/service.ts:1447 e tabelas de jobs | Arquitetural: entrega assíncrona em BullMQ e PostgreSQL | Observabilidade e garantias diferentes; worker homônimo não drena tabela | Documentar responsabilidade, consolidar apenas depois de escolher garantias. HIGH |
| D-010 | deploy-edge-homolog.yml e deploy-edge-production.yml | Literal/infra: sincronização e reload do edge | Mesmas falhas duplicadas e recurso compartilhado | Corrigir S-005 antes de extrair workflow reutilizável. HIGH |
| D-011 | web-security-homolog.conf, web-security-production.conf e vercel.json:37 | Config/security: CSP | Regras podem divergir entre plataformas | Validar paridade com variantes legítimas por host. HIGH |
| D-012 | .agent/skills/* × .codex/skills/*; .node-version × .nvmrc | Literal: quatro pares de skills e runtime version | Divergência futura; consumidores distintos | KEEP; só consolidar com suporte das duas ferramentas. HIGH |
| D-013 | assets/logo.png × medcortex-logo.png | Literal binária | 200.201 bytes duplicados no source | O-001, preservar consumidor atual. HIGH |
| D-014 | API scheduling-policies.ts / scheduling.use-cases.ts versus Agenda.tsx e CRUD do adapter | Business logic arquitetural | UI impõe restrições que outros clientes contornam; regra canônica não alcançada | Aplicação deve ser autoridade de invariantes; UI pode antecipar feedback. HIGH |

Não há evidência de que cada primitiva Radix deva ser combinada com outra. Dialog, Sheet, AlertDialog, página e linha de paciente possuem responsabilidades distintas; nomes semelhantes não demonstram duplicação.

## 8. Broken Code

| ID | Arquivo / linha | Problema e evidência | Severidade / confiança | Recomendação |
|---|---|---|---|---|
| B-001 | API clinic-operations/infrastructure/postgres-clinic-operations.adapter.ts:23/:97 e controller.ts:140/:155 | transitionOnboarding/listProfessionals ausentes; deleteService retorna void em vez de ServiceDeletionResult; TS2416 reproduzido | HIGH / HIGH | Implementar contrato real; exercício HTTP com adapter concreto |
| B-002 | web/src/pages/Onboarding.tsx:828; onboarding/Step8Billing.tsx:98/:231 | billingAvailable extra na prop, ausente no hook; totalSteps incompatível com OnboardingHeader; três erros TS reproduzidos | HIGH / HIGH | Reconciliar contratos de props/hooks |
| B-003 | Step8Billing.tsx:79/:182; API clinic-operations.controller.ts:42 | Conclusão usa PATCH com onboarding_step/completed_at explicitamente proibidos; retorno esperado 400 quando passo acessível | HIGH / HIGH | Usar operação canônica de transição; validar cobrança e retry |
| B-004 | API clinic-operations.module.ts:21; adapter.ts:7/:18/:116 | SchedulingPort ligado a objeto sem executeAtomicCommand/checkAvailability; CRUD ignora professional_member_id e timezone; 30 testes do adapter falham | HIGH / HIGH | Conectar persistência transacional e invariantes sem descartar os testes novos |
| B-005 | API workers/processors/{ai-processing,calendar-sync,notification,whatsapp-event}.processor.ts:8 | process retorna accepted sem operação; dead-letter também é placeholder | HIGH se publicado como processamento / HIGH | Definir suporte efetivo e estado explícito; não anunciar sucesso de trabalho não realizado |
| B-006 | .github/workflows/ci.yml:120/:133 | Guardas usam src/vite.config.ts/dist/public da raiz; caminhos mudaram; erro de rg não reprova if | HIGH para gate / HIGH | Corrigir alvos e distinguir erro de “nenhuma ocorrência” |
| B-007 | Dockerfile:39; package.json:9; contracts/package.json exports | Build web não compila contratos que exportam dist; build API anterior no CI pode mascarar pré-requisito | HIGH / HIGH estático | Build limpo deve ordenar contratos antes de web; execução limpa pendente |
| B-008 | infra/ansible/playbooks/bootstrap-vps.yml:9 | Role medcortex-api não existe; diretório presente chama-se cortexos-api | MEDIUM / HIGH | Corrigir resolução da role e validar inventário |
| B-009 | web/src/hooks/usePatientsDirectory.ts:95; Patients.tsx:534/:645 | “Última consulta” usa maior data de qualquer appointment, incluindo futuro/cancelado | MEDIUM / HIGH | Definir consulta realizada e filtrar status/período |
| B-010 | Billing.tsx:157, Settings.tsx:174, Step8Billing.tsx:102, Onboarding.tsx:269, AppSidebar.tsx:99 | Leitura user_metadata.full_name de usuário cujo contrato é fullName | MEDIUM / HIGH | Usar contrato atual e remover casts que encobrem incompatibilidade |
| B-011 | API clinic-operations.controller.ts:247/:271/:299; audit.service.ts:91 | Mutação é concluída antes de audit.record em transação separada; falha na auditoria pode gerar 500 após persistência | HIGH / HIGH | Mutação e evidência na mesma transação quando obrigatórias; idempotência de retry |
| B-012 | diretório local raiz vite.config.ts | Comando Vitest convencional falhou ao tentar carregar diretório como config; não reproduzível no checkout Git sem esse diretório | MEDIUM local / HIGH | Investigar artefato local; não “corrigir” código de teste para contorná-lo |
| B-013 | web/src/pages/Agenda.tsx:109/:122/:981/:1240 | Formulário converte horário no fuso do navegador; FullCalendar não recebe timezone da clínica, mostrado apenas no rótulo | HIGH integridade de horário / HIGH | Conversão explícita de fuso; testar navegador/clínica em fusos distintos |
| B-014 | API health/health.controller.ts:43/:71 | workers/diagnostics usam configuração esperada, sem heartbeat de worker real | MEDIUM / HIGH | Separar liveness HTTP de readiness dos processadores |

GoogleCalendarAdapter.createEvent/updateEvent respondem 501; capability correspondente está implemented:false. Chat declara envio desabilitado. São implementações incompletas/reservadas, não falhas de import nem APIs produtivas comprovadas. TODO e comentários futuros não foram tratados como lixo.

## 9. Dependency Report

74 dependencies e 23 devDependencies no manifest raiz; zod também é declarado corretamente pelo package de contratos. O apêndice B classifica todas as declarações diretas e suas versões resolvidas.

- **Sem import/config/script consumidor encontrado:** @langchain/core, @langchain/langgraph, axios, nanoid direto, next-themes, streamdown, tailwindcss-animate, add. O agente usa integração Gemini própria; tema usa ThemeContext; requisições usam fetch. Classificação: INVESTIGATE, confiança HIGH na ausência detectada/MEDIUM na necessidade. Dependências transitivas homônimas não autorizam remover o pacote transitivo.
- **Somente consumidores órfãos:** three, react-day-picker, cmdk, embla-carousel-react, input-otp, react-resizable-panels, vaul e 20 pacotes Radix listados no apêndice. Decidir junto com as primitives, não isoladamente.
- **Tooling a investigar:** @tailwindcss/typography, autoprefixer e declaração direta de postcss não têm configuração própria encontrada; postcss continua necessário transitivamente ao build. tsx pode ser carregado por tooling; ausência de import não prova inutilidade.
- **Tipos:** @types/three está em dependencies, embora seja apenas tipagem e seu consumidor three esteja órfão. Demais @types e @nestjs/platform-express têm uso por tipagem/framework, mesmo sem import direto.
- **CSS/build:** tailwindcss e tw-animate-css têm imports CSS reais; não são unused. Prettier/TypeScript/Vite/Vitest/Playwright são entradas CLI.
- **Compatibilidade declarada:** @builder.io/vite-plugin-jsx-loc@0.1.1 declara peer Vite 4/5, mas é carregado com Vite 7 (lockfile:416). Não prova falha em toda compilação; exige decisão explícita e verificação.
- **Arquitetura de dependências:** o pacote raiz faz runtime API carregar superfície instalada da web; Docker API copia node_modules amplo. Contratos exportam dist, mas o build web isolado não garante sua geração.
- **Deprecated no lockfile:** @ungap/structured-clone@1.3.0 (aviso CWE-502), recharts@2.15.4 (branch sem manutenção), tar@7.5.1 e uuid@10.0.0. Aviso de depreciação e exploit são classificações distintas.
- **Funções sobrepostas legítimas:** FullCalendar é agenda; react-day-picker é calendário primitivo órfão. Fetch vs axios não tem coexistência produtiva comprovada. clsx, tailwind-merge e class-variance-authority cumprem papéis complementares.

### Vulnerabilidades: resultado e alcance

Consulta somente leitura ao endpoint público npm de advisories, enviando apenas nomes/versões públicos extraídos da seção packages do lockfile: 786 nomes, 27 com resposta, 126 registros, 116 URLs únicas. Distribuição dos registros: 2 critical, 43 high, 71 moderate, 10 low. Duplicatas de URL ocorrem por pacote/faixa. Isso é triagem do lockfile, não contagem de exploits, não SBOM de uma imagem final e não prova de uso de cada versão.

Os dois registros critical são tar e Vitest. Tar entra por @tailwindcss/oxide, no build; Vitest exige condições de servidor UI/API/Browser Mode descritas no [advisory oficial](https://github.com/vitest-dev/vitest/security/advisories/GHSA-5xrq-8626-4rwp). Nenhum servidor Vitest UI foi usado nesta auditoria. O advisory oficial e o registro npm apresentam limites corrigidos diferentes para Vitest; ambos incluem 2.1.9. Selecionar versão corrigida após reconciliar a fonte, sem upgrade cego.

Vite 7.1.9 e Vite 5.4.20 transitivo estão em faixas afetadas; o projeto usa host:true/--host em desenvolvimento Windows, tornando pertinente a exposição de arquivos do [advisory Vite](https://github.com/vitejs/vite/security/advisories/GHSA-fx2h-pf6j-xcff). Isso não significa que Nginx estático em produção tenha a mesma falha.

Nodemailer é runtime real, mas o adapter monta from/to/subject/text e não aceita opções raw/attachments do cliente; vários gadgets publicados não têm caminho demonstrado aqui. Axios e a cadeia streamdown/Mermaid/DOMPurify não têm consumidor produtivo encontrado. Multer está instalado via framework, sem endpoint de upload identificado. A triagem por pacote e fonte está no apêndice C.

Recomendação: priorizar dependências efetivamente expostas, depois ferramentas que acessam segredos de desenvolvimento/build; remover declarações confirmadas sem uso apenas na remediação. Reexecutar audit após lockfile revisado e testar incompatibilidades. Nenhuma dependência foi alterada.

## 10. Database / Supabase

**Schema declarado:** 28 tabelas de aplicação em 12 migrations, mais schema_migrations criada pelo runner. Quatro funções PL/pgSQL, 20 triggers e 24 nomes distintos de índices explícitos (além dos índices implícitos de PK/UNIQUE). Um índice é declarado idempotentemente em duas migrations. Nenhuma view, policy RLS, RPC Supabase, Storage bucket ou Edge Function Supabase foi encontrado.

| Tabelas | Responsabilidade / consumidor SQL | Isolamento e estado |
|---|---|---|
| users, credentials | Identidade global; PostgresIdentityAccessAdapter | user_id; problema de escopo do perfil/convites em S-001/S-002 |
| sessions, password_reset_tokens | Sessões e recuperação | user_id, hash de token, expiração/revogação; KEEP |
| invitations | Convite a uma clínica | clinic_id/email; aceitação altera credencial global; KEEP + IMPROVE |
| clinics, clinic_members | Tenant e associação/papéis | clinicId = tenantId; membership central; KEEP |
| plans | Catálogo global | Compartilhamento intencional; não exige clinic_id |
| services, patients | Catálogo e diretório por clínica | Queries filtradas por clinic_id; soft delete; KEEP |
| appointments | Agenda, snapshots de nome e vínculos | FKs compostas por tenant após 0005; regras operacionais incompletas no adapter |
| clinic_notifications | Avisos por clínica | Leitura ativa; emissor produtivo além de seed não confirmado; INVESTIGATE |
| billing_customers, subscriptions, billing_invoices | Projeção Asaas | clinic_id; algumas FKs simples não garantem combinação tenant/subscription; defesa adicional recomendada |
| billing_events | Ingestão/idempotência de provedor | clinic_id pode ser nulo antes de resolver evento; não é erro por si só |
| clinic_entitlements | Direitos/plano por clínica | PK clinic_id; usado por billing, equipe e capabilities |
| whatsapp_connections | Conexão por tenant e identificador externo | Unicidade parcial clinic/phone; lookup de provedor legítimo |
| whatsapp_connection_credentials | Credencial da conexão | Via connection_id; criptografia na aplicação; ausência de clinic_id não prova vazamento |
| whatsapp_webhook_events | Inbox persistente | Referências de tenant/conexão; processamento global controlado |
| whatsapp_messages | Mensagens e deduplicação | clinic/connection/contact; FK simples requer confiança no serviço |
| whatsapp_conversation_jobs | Fila SQL | Claim com SKIP LOCKED; recuperação/retry; diferente de BullMQ |
| whatsapp_agent_runs | Evidências de execução IA | Snapshots sensíveis; retenção e acesso precisam ser definidos |
| whatsapp_message_status_events | Histórico de entrega | Vinculado à conexão/tenant; KEEP |
| outbox_eventos | Fundação de eventos NAF | Sem chamador de emissão e sem entregador identificado; KEEP planejado |
| auth_signup_attempts | Limites de cadastro | Email/IP e tempo; KEEP, definir expurgo |
| audit_log | Trilha append-only com cadeia hash | Imutabilidade por triggers; não protege de administrador que possa desabilitá-los |
| scheduling_commands | Evidência idempotente imutável | Sem consumidor SQL produtivo encontrado; novo adapter ainda não implementado; KEEP necessário |
| schema_migrations | Controle operacional do runner | Identifica apenas filename; não detecta mudança de conteúdo |

### Histórico e integridade

| Migration | Função | Avaliação |
|---|---|---|
| 0001 | 24 tabelas base, timestamps/triggers | Alterada localmente: onboarding_version e constraints adicionados. Não editar histórico novamente |
| 0002 | Profissional na agenda e FK de tenant | KEEP; não remover por índice reaparecer em 0005 |
| 0003 | Outbox NAF | Fundação sem fluxo completo |
| 0004 | Tentativas de cadastro | KEEP |
| 0005 | Corrige referências cross-tenant e adiciona/valida FKs compostas paciente/serviço/profissional | Controle importante; aplicação no banco vivo não comprovada |
| 0006 | Audit log/hash/triggers | Nova, não rastreada; depende de pgcrypto |
| 0007 | Separa domínio billing de finance no audit | Nova, manter sequência |
| 0008 | Normaliza áreas e especialidades | Nova; transformação de dados pede dry-run em cópia |
| 0009 | Versiona/normaliza onboarding | Nova; cobre adição local de 0001, mas não legitima reescrever histórico |
| 0010 | Timezone e checks de agenda | Checks de agenda NOT VALID; dados antigos não são certificados; timezone só nonblank no banco |
| 0011 | scheduling_commands, FK composta, triggers imutáveis | Evidência sem produtor implementado |
| 0012 | actor_type agent no audit | Nova; manter tipos/constraints sincronizados |

O runner migrate.ts:21–39 ordena arquivos e pula filename existente; não há checksum nem lock global de migração. Há transação por migration, mas dois runners concorrentes podem disputar a mesma versão. Ambientes já migrados não reaplicariam a edição de 0001; bancos novos e existentes precisam convergir por migrations aditivas verificadas. Nenhuma migration foi aplicada nesta auditoria.

O SQL usa parâmetros para valores. A interpolação de tabela/campo no adapter clínico vem de chamadas internas e allowlists; não foi demonstrado SQL injection por esse mecanismo. SELECT * e Record<string,unknown> ampliam o contrato retornado e dificultam detectar colunas novas/incompatíveis.

Não se classificou tabela ou coluna como abandonada por ausência de uso isolada. scheduling_commands, onboarding_version, professional_member_id e timezone são necessários ao escopo explicitamente implementado nos contratos/testes; o problema é integração incompleta.

## 11. Multi-tenancy

| Caminho | Garantia encontrada | Limitação / prioridade |
|---|---|---|
| Navegador | Gates de sessão/onboarding/capabilities; clinicId nos requests | Não é fronteira de autorização; servidor precisa validar cada acesso |
| Clínica/paciente/serviço/agenda | AuthService → ensureClinicAccess/PlanAccess; SQL com clinic_id | FKs 0005 protegem relações; validar aplicação e testes A/B contra DB real |
| Equipe | ensureClinicOwnerAccess + membership do tenant e lock de assentos | Perfil global ainda é alterado por owner local: S-001 |
| Identidade/convite | Hash, uso único e prazo do token | Convite não deve redefinir credencial global existente silenciosamente: S-002 |
| Billing | Acesso de clínica antes das operações; conferência de entidade nos serviços | FKs simples e lookups por IDs externos dependem do serviço; testes de associação cruzada pendentes |
| WhatsApp usuário | Sessão/CSRF e acesso à clínica da conexão antes de envio | Não foi provado envio cross-tenant; preservar testes send-message-auth |
| Webhook Meta/Evolution | Assinatura/token; conexão resolvida por identificadores do provedor | Não confiar em clinicId enviado pelo payload; verificar associação externa em homolog |
| Jobs SQL | Claim global interno; histórico filtrado por clinic/connection/contact | FKs simples e snapshots persistidos dependem da consistência criada pelo serviço |
| AgentToolService | TrustedContext tipado/validado e confirmação de mutação | Não foi encontrado consumidor produtivo que forneça esse contexto; integração ainda pendente |
| BullMQ | Envelope com contexto, fila por ambiente, worker interno | Fila não é autorização por tenant; vários handlers não fazem operação |
| Outbox/audit | clinic_id no evento; audit pode ter eventos globais | Sem RLS ou role dedicada demonstrada; evitar leitura administrativa irrestrita |
| Banco | Separação lógica clinic_id + algumas FKs compostas | Nenhuma política RLS declarada; grants/roles reais não inspecionados |
| Storage/Server Actions | Não encontrados | Não aplicável ao runtime descoberto |

Não há prova de vazamento de prontuários entre tenants nesta auditoria. Há prova de **integridade cross-tenant do perfil global comprometida pelo escopo de autorização**. Ausência de RLS é risco de defesa em profundidade, não exploração automaticamente demonstrada. Acesso direto ao PostgreSQL por papel de aplicação deve ser restrito, e a política de isolamento precisa ser testada no banco, não apenas em mocks.

## 12. Security Findings

| ID | Gravidade contextual | Evidência / confiança | Impacto e correção sugerida |
|---|---|---|---|
| S-001 | HIGH | identity-access/infrastructure/postgres-identity-access.adapter.ts:642 e :708; HIGH | Owner local altera users.full_name global ao convidar email existente ou editar membro. Separar perfil global de atributos de membership; exigir autoridade global/autocadastro para perfil |
| S-002 | HIGH | Mesmo adapter:415–445; HIGH comportamento, MEDIUM exposição | Aceitar convite faz upsert de credentials e reativa usuário global, sem revogar sessões. Token exige acesso ao email; não foi demonstrado takeover sem token. Para conta existente, aceitar associação sem redefinir senha; fluxo de senha separado com revogação |
| S-003 | HIGH | common/http/http-error.filter.ts:84–109 e quatro falhas de teste; HIGH | Log registra error/details e URL com query; HttpException pode devolver mensagem interna. Aplicar redator comum, remover query e separar mensagem pública de diagnóstico |
| S-004 | HIGH em DB remoto | postgres.database.ts:11 e migrate.ts:17; HIGH | rejectUnauthorized:false aceita certificado não confiável. Configurar CA/validação e separar política local/remota; não confundir TLS criptografado com identidade verificada |
| S-005 | HIGH, topologia compartilhada | deploy-edge-homolog.yml e production.yml:103–105/:135–137, grupos concurrency distintos; HIGH código / MEDIUM estado remoto | Homolog sincroniza toda conf incluindo produção no mesmo edge. Serializar recurso compartilhado, restringir conteúdo/ref promovido e preservar gate de produção |
| S-006 | HIGH | http-app.ts:77; rate-limit.middleware.ts:93/:220; config.ts:173; Nest instalado registra body parser durante init; HIGH ordem / MEDIUM confirmação HTTP | Rate limiter é app.use antes do parser Nest e lê request.body: dimensões por email/token podem não existir. Compose também não passa TRUSTED_PROXY_HOPS, agrupando IPs no proxy. Ordenar parser/limites corretamente e testar bootstrap HTTP real |
| S-007 | HIGH de tooling; CRITICAL publicado condicional | Lockfile + npm: Vitest/tar critical; Vite high. HIGH presença; MEDIUM exposição | Dependências vulneráveis podem comprometer máquina/build se caminho exposto. Priorizar Vite --host Windows e servidores UI; revisar cadeia e versões corrigidas. Não há exploração produtiva critical demonstrada |
| S-008 | MEDIUM | messaging adapter:409–430; SQL agent_runs/messages; HIGH | Histórico, prompt, request/response e mensagens persistidos. Definir retenção, acesso, expurgo e minimização; não presumir dado sintético em produção |
| S-009 | MEDIUM, potencial HIGH ao ampliar acesso | SQL sem RLS/grants dedicados; FKs simples em billing/messaging; HIGH declaração / LOW live | Definir role de aplicação e matriz de isolamento; compor FKs relevantes e avaliar RLS sem tratar API atual como bypass comprovado |
| S-010 | MEDIUM | web/src/contexts/AuthContext.tsx:98–100; HIGH | Falha de logout é engolida, UI diz que saiu mas cookie/sessão podem continuar válidos. Só confirmar logout após resultado; fluxo explícito para erro e limpeza de cache |
| S-011 | MEDIUM | .dockerignore; Dockerfile:13/:27; HIGH | Bundle/caches/.vercel e artefatos locais podem entrar no contexto Docker. Ampliar exclusões e usar contexto limpo. Não foi demonstrado secret na imagem final |
| S-012 | MEDIUM | billing.controller.ts:87 e deploy/nginx/snippets/proxy-headers.conf; MEDIUM | remoteIp usa primeiro X-Forwarded-For, diferindo de request.ip. Se upstream não remove header recebido, cliente influencia IP enviado ao provedor. Usar política única com cadeia de proxies confiável |
| S-013 | HIGH integridade de evidência | B-011, audit.service.ts:91; HIGH | Mutação pode ocorrer sem trilha se append separado falhar; retry pode duplicar operação. Atomicidade e idempotência são anteriores a refatoração estética |

**CRITICAL:** dois alertas publicados de bibliotecas, com precondições descritas; nenhum exploit crítico confirmado no fluxo SaaS. **LOW:** exposição de nomes antigos/diagnósticos estruturais e placeholders documentais é secundária e não foi promovida artificialmente a incidente.

Controles positivos verificados: hash Argon2id; hashes de tokens/sessões; consumo transacional de tokens; CSRF em mutações autenticadas; verificação de membership; autenticação de webhooks; criptografia de token Meta; middleware operacional fail-closed para /health/* detalhado; CORS por allowlist; headers de segurança; queries parametrizadas; FKs compostas na agenda; testes de segurança existentes.

O middleware de HealthModule protege redis/postgres/queues/workers/diagnostics por token operacional. /health é liveness público mínimo. Não se declarou esses endpoints desprotegidos só por não haver guard no controller.

### Secrets e material sensível

Busca por formatos de chave privada, tokens GitHub, Google, AWS, tokens sk-* e JWT no snapshot e nas **18 revisões Git alcançáveis**: nenhuma ocorrência nos padrões examinados. Nenhum .env real encontrado no índice ou nos nomes históricos consultados. Isso não equivale a certificação de ausência de qualquer secret: credenciais arbitrárias, blobs não alcançáveis e sistemas externos exigem ferramentas/política próprias.

Os três .env locais existem e estão ignorados; seus valores não foram publicados. Ainda contêm nomes de variáveis Supabase/LangSmith/Vercel legadas. Não se confirmou necessidade, validade nem vazamento dessas chaves. Exemplos/CI contêm credenciais sintéticas de teste; não devem ser confundidas com secrets de produção.

## 13. Frontend

Rotas e páginas: landing, login/signup, callback, convite, reset, dashboard, pacientes, agenda, serviços, configurações, onboarding e billing condicionado. /relatorios é alias de /financeiro; /financeiro aponta para NotFound e capability false. CortexAI está roteado, condicionado a ai_agent false; isso não torna todo seu código removível. Chat tem rota por constante CHAT_MODULE.route e shell explícito.

Providers/estado: React Query global, AuthContext e ThemeContext; ThemeSessionSync integra preferência de sessão. Não há Redux/Zustand nem acesso direto ao Supabase encontrado. Não foi encontrado lazy loading de páginas: imports estáticos em App.tsx incluem páginas condicionais no grafo de build.

| Área | Evidência | Avaliação / ação |
|---|---|---|
| Agenda | 1.565 linhas; regras, modal, FullCalendar, navegação e conversão local | KEEP + IMPROVE; B-004/B-013 antes de extração visual |
| Onboarding | 1.124 linhas; Step6AiConfig 1.609 linhas | Coordenação, persistência, prompt e UI acoplados; B-001/B-002/B-003 |
| Dashboard | 995 linhas; useDashboardOverview 838 | Cálculos/transformações na UI; definir semântica dos indicadores |
| Settings | 845 linhas; useSettingsPageData 994; TeamManagementCard 820 | Muitas responsabilidades, contratos e estado duplicado; consolidar por função |
| Patients / Services | 937 / 864 linhas | CRUD e regras de apresentação; B-009 e D-002 |
| CSS | index.css central e classes utilitárias; tokens cc-* e mc-* coexistem | Herdado e usado; não recomendar renomeação cosmética em massa |
| Assets | Duas baselines Playwright usadas por convenção; logos atuais com imports | KEEP; somente O-001 tem duplicação binária sem consumidor |
| Formulários | BillingCardForm usa React Hook Form/Zod; outros usam estado e validações próprias | Convivência possível; padronizar invariantes/erros e não toda UI por estética |
| Marketing | TestimonialsSection.tsx:5 contém nomes e números fixos apresentados como resultados reais | INVESTIGATE origem/autorização; não afirmar que são reais nem fictícios |
| Chat | Chat.tsx:80, envio disabled; módulo backend vazio | Shell intencional; capability “implemented” significa UI, não conversa operacional |

Não foi demonstrada necessidade de criar um novo PatientCard/PatientRow comum: a repetição relevante encontrada está em formulários, transformações, tipos e transporte.

## 14. Backend e APIs

Foram encontrados **62 pares método/caminho** nos controllers. O inventário completo, com consumidor, autenticação, responsabilidade, status e fonte está no apêndice D. Caminhos são internos da API; Vercel/proxy local acrescentam /api, enquanto origem dedicada usa diretamente /auth, /clinics, /team, /whatsapp e /webhooks.

Classes de consumidores: web por clientes HTTP; provedores externos; operação por token; scripts/administradores; consumidor ainda não encontrado. Nenhum endpoint externo foi classificado DEAD apenas por não aparecer no frontend.

Pontos principais:

- Há dois POSTs Meta para a mesma ingestão; verificar URL configurada nos provedores antes de deprecar.
- /team/internal/auth/resolve exige sessão e valida membership; “internal” no nome não é controle de acesso, mas o código não é anônimo.
- POST /auth/invitations e POST /team/clinics/:clinicId/members se sobrepõem no caso convite/equipe; ambos delegam à identidade, preservando diferença de contrato.
- /health/workers retorna topologia esperada, não atividade real.
- CRUD clínico e serviços Billing/WhatsApp não seguem o mesmo grau de separação. WhatsAppService tem 1.818 linhas e BillingService 1.093; o risco é concentração de regras e efeitos, não a contagem sozinha.
- listPatients/listAppointments retornam conjuntos completos por clínica. Filtros, ordenação e agregações subsequentes na UI não reduzem carga da API. Introduzir consultas paginadas/por intervalo antes do crescimento dos tenants.
- Jobs e eventos não são todos equivalentes: billing processa evento; quatro outros workers somente reconhecem; outbox NAF não entrega; drains SQL WhatsApp são operações administrativas reais.

## 15. Types, Schemas e modelos

| Entidade | Representações | Fonte de verdade recomendada |
|---|---|---|
| User/Session | authApi AuthUser; identity-access port/UserRow; restos user_metadata | Contrato HTTP inferido de schema; banco permanece autoridade de persistência; B-010 |
| Tenant/Clinic | clinics row, ClinicRow em vários hooks, ClinicProfileDraft, ClinicProgressRow | Contrato de leitura/patch de clínica; view models separados por intenção; tenantId=clinicId documentado |
| Professional/Member | clinic_members; identity access; teamApi; ProfessionalListItem | Membership/papel em identidade; DTO de profissional elegível à agenda; não criar tabela duplicada automaticamente |
| Patient | PatientRow/PatientsDirectoryItem; Record no port; Zod no backend | Schema de comando e DTO de resposta; “ativo/novo” da UI não é status clínico persistido |
| Appointment | SQL, schemas, AppointmentRow em três hooks, AppointmentSnapshot, AppointmentStatus | Estado/invariantes em scheduling; DTO compartilhado com campos/fuso explícitos |
| Service | SQL e schema; ServiceRow/ServiceMode em Step5 e hook | Schema/DTO comum; formulário reutilizável se mesma operação |
| Billing | tipos backend × billingApi; ClinicEntitlements | Contrato de fronteira compartilhado; mapeamento camelCase/snake_case explícito |
| Conversation/Message | MessagingPort, JSON persistido, tipos do agente | Não há tabela conversations; conversa derivada por tenant/conexão/contato. Documentar essa chave |
| Eventos | EventoVertical em contracts, CortexEvent e IntegrationEvent na API | Diferenciar evento interno de provedor e envelope NAF; não fundir apenas porque ambos se chamam evento |
| Onboarding/areas/capabilities | packages/cortexos-contracts | Fonte compartilhada já existe e deve ser preservada |

Schema SQL, DTO HTTP e view model não precisam ser um único tipo universal. Devem ter transformações verificáveis. O atual uso de Record<string,any/unknown> e casts permite que o compilador não detecte métodos ausentes no binding de SchedulingPort.

## 16. Testes e validação executada

Inventário: 39 arquivos unitários da API, quatro de contracts, cinco unitários web e oito E2E Playwright. Há mocks de DB/serviços, fixtures HTTP no authenticatedAppMock e duas imagens de baseline. Os seis scripts são verificadores operacionais/integração; não são experimentos só por começarem com verify.

| Verificação | Resultado | Limite |
|---|---|---|
| TS web, tsc --noEmit | FAIL: três erros de props/hook no onboarding/cobrança | Executado no Node local, com dependências presentes |
| TS API, tsc --noEmit direto | FAIL: TS2416 deleteService | Não executou contracts:build nem alterou dist |
| TS contracts, --noEmit | PASS | Não garante build/exports em checkout novo |
| Vitest CLI convencional | Falha ao carregar diretório vite.config.ts local | Contaminação local, não diagnóstico de Git limpo |
| Vitest controlado, config:false/cache:false | 48 arquivos; 45 passam / 3 falham; 370 testes, 336 passam / 34 falham; sem erros de suite ao final | Configuração em memória; URL sintética de banco; mocks, sem banco real |
| Scripts de DB/migration/restore | Não executados | Alterariam banco/ambiente; revisão estática apenas |
| E2E | Não executados | Iniciam servidor e emitem artefatos; fixtures não provam backend real |
| Build web/API/Docker completo | Não executado | Typechecks já falham; preservação dos artefatos existentes |
| Lint | Inexistente como gate configurado | Não se inventou comando ou configuração durante auditoria |
| Vulnerabilidades | Consulta pública do lockfile concluída | Triagem de presença/faixas, não análise de exploit integral |

A execução controlada selecionou source de API, contracts e web/lib; desativou descoberta automática de config e cache, limitou workers e usou DATABASE_URL sintética apontando para porta sem serviço. Cinco suites que inicialmente exigiam a presença da variável passaram a carregar; a execução final não apresentou erros de suite. Não se carregaram .env reais.

Falhas finais:

- postgres-clinic-operations.adapter.scheduling.spec.ts: 15 testes — métodos ausentes.
- postgres-clinic-operations.adapter.spec.ts: 15 testes — contrato transacional/onboarding/serviços/invariantes ausente no adapter.
- http-error.filter.spec.ts: quatro dos cinco testes — filtragem/mensagem/log diferentes do comportamento exigido.

Os 30 testes do adapter representam capacidades descritas por port/specs/migrations. Não há evidência suficiente para descartá-los como obsoletos. Alguns mocks esperam transação onde a implementação usa query direta; esse fato sozinho não prova cada regra, mas métodos ausentes e divergências de contrato confirmam o problema.

Lacunas prioritárias: integração HTTP com DI e parser reais; tenant A/B em todos os recursos; convite de conta existente; logout com falha; concorrência/replay/overlap de agenda com adapter real; onboarding até conclusão; timezone de clínica diferente do navegador; falha de audit após mutação; reinício/retentativa de workers; restore e deploy/rollback em ambiente descartável; E2E com backend real para smoke crítico.

## 17. Configurações

| Configuração | Estado / evidência | Ação |
|---|---|---|
| TS web/API | strict e aliases coerentes; API exclui *.spec.ts; checks falham por código | KEEP + IMPROVE |
| TS build contracts | Exclui *.test.ts, mas três testes *.spec.ts são emitidos | Excluir specs da distribuição, preservar testes |
| tsconfig.node web | Não ligado ao check principal | Integrar verificação da configuração; não classificar como lixo |
| ESLint/lint | Sem configuração/gate encontrado | Definir baseline sem autofix massivo |
| Prettier | Configurado; format escreve tudo; falta check em CI | Acrescentar gate não mutante durante remediação |
| Tailwind | v4 via plugin Vite e imports CSS | KEEP; não presumir falta de tailwind.config como erro |
| Vite | root correto; outputs aninhados; peer jsx-loc incompatível; host exposto em dev | B-007 e S-007 |
| Env | Contratos amplos, porém omitem PUBLIC_SIGNUP_*, RATE_LIMIT_*, TRUSTED_PROXY_HOPS e alguns aliases | Documentar obrigatório/opcional/default e encaminhar no Compose |
| Compose | Fonte canônica Hostinger; local inclui Evolution; wrappers por ambiente | KEEP; esclarecer staging versus homolog |
| Vercel | Entrada e rewrite próprios; documentado homolog temporário | KEEP condicionado ao ambiente; comprovar operação de jobs |
| Docker | Build multi-stage; API traz SQL/dist; contexto local amplo | B-007/S-011; isolar dependências de runtime futuramente |
| Ansible | Role inexistente no bootstrap; inventário staging diverge do nome homolog | B-008; confirmar uso antes de retirar wrappers |
| CI | Muitos gates úteis; guardas de caminhos obsoletos; não executa unit web/E2E/lint | Corrigir antes de considerar checks suficientes |

Não foram encontradas configurações Next.js, rotas App Router, Server Actions, Prisma, Supabase migrations/functions ou monorepo com packages de app independentes. Arquivos/directories com nomes antigos não implicam stack antigo ativo.

## 18. Git hygiene

Não há node_modules, dist, .env reais, logs, bundle Git, dumps ou resultados de testes rastreados no índice examinado. .gitignore cobre esses grupos. A guarda CI de secrets, porém, verifica somente quatro nomes .env na raiz, não todos os padrões sensíveis.

O principal problema é **baseline não consolidada**: 112 M, 2 D e 116 arquivos novos, incluindo migrations 0006–0012, controles de segurança, módulos e testes. Não fazer reset, checkout, clean ou remoção para “limpar” esse estado. Revisar e separar commits por dependência após esta auditoria.

.dockerignore e .gitignore têm propósitos diferentes: o bundle ignorado pelo Git ainda pode entrar no contexto Docker local. Arquivos .agent/.codex duplicados atendem ferramentas diferentes. As duas PNGs Playwright são fixtures válidas, não builds indevidos.

Há 18 revisões alcançáveis no clone examinado. O histórico remoto completo, reflogs, objetos não alcançáveis e backups privados não foram certificados. A estratégia de branches e as proteções efetivas precisam ser verificadas no servidor Git; docs antigas não provam o estado atual.

## 19. Documentação versus implementação

| Documento | Classificação | Evidência / recomendação |
|---|---|---|
| README.md | CONTRADITÓRIA / DESATUALIZADA | :39–40 fala em módulos congelados fora do bootstrap e aponta arquivo excluído; AppModule atual os importa |
| README.whatsapp.md | PARCIAL / DESATUALIZADA | Links absolutos de outra máquina :29–34; comandos check:cortexos/cortexos:build inexistentes :116; afirma não haver Evolution local :101 |
| docs/README.md | PARCIALMENTE CORRETA | Distingue material histórico/temporário; preservar classificação, atualizar navegação |
| docs/cliniccortex-documentacao-completa.md | PARCIAL / HERDADA | Útil para endpoints e origem; não substitui snapshot atual de contratos/persistência |
| docs/vercel-supabase-temporary-deploy.md | TEMPORÁRIA / PARCIALMENTE CORRETA | Declara homolog-only e PostgreSQL hospedado; título não prova uso de SDK/Auth Supabase |
| docs/authenticated-ui-shell.md e capacidades.md | ÚTEIS / PARCIAIS | Shell/capabilities existem; disponibilidade da UI não prova integração de conversa/agendamento |
| ADRs e runbooks Postgres/auth/rollback | PARCIALMENTE CORRETOS | PostgreSQL/pg e identidade própria reais; evidências operacionais remotas ainda pendentes |
| docs/git-worktree-governance.md | HISTÓRICA / A REVALIDAR | Registra proteções “Not enforced” em julho; não consultado estado remoto atual |
| docs/auditoria-medcortex-v1-2026-07-25.md | HISTÓRICO | Alguns achados antigos já não descrevem workflows atuais; manter como snapshot, ligar a este |
| .napse/progress.md | DESATUALIZADA | Estado de W2/PR não acompanha HEAD e alterações locais |
| OpenSpec | PROPOSTA/ALVO, não prova de entrega | Port, testes e migrations avançaram além do adapter atual; marcar tasks com evidência |
| Infra env examples | PARCIAIS | Faltam famílias de variáveis de segurança e diferenças de ambiente |
| Arquitetura/fluxos efetivamente executados | INCOMPLETA antes desta auditoria | Usar mapas deste relatório como baseline revisável, não como contrato imutável |

Nomenclatura: cc-*, cliniccortex, cortexos-api, medcortex e staging/homolog coexistem. A prioridade é nome de serviço/role/ambiente que quebra resolução ou aponta operação ao destino errado. utils.ts web contém utilitário de classes e não se mostrou depósito genérico; renomeá-lo por estética não se justifica.

## 20. Technical Debt Register

Esforço relativo: S = ajuste localizado; M = múltiplos contratos/testes; L = fluxo de produto/persistência/operação. Não é promessa de prazo. P0 = integridade/segurança/compilação bloqueiam dependentes; P1 = impacto relevante e provável; P2 = backlog delimitado.

| Debt ID | Área | Problema / referência | Consequência | Severidade | Esforço | Prioridade justificada |
|---|---|---|---|---|---|---|
| T-001 | Persistência clínica | B-001/B-004 | Rotas falham e regras não executam | HIGH | L | P0: chamadas atuais + bloqueia onboarding/agenda/agente |
| T-002 | Onboarding | B-002/B-003 | Compilação e conclusão bloqueadas | HIGH | M | P0: fluxo de entrada obrigatório |
| T-003 | Identidade tenant | S-001 | Alteração de perfil fora da autoridade do tenant | HIGH | M | P0: caminho owner acessível + afeta identidade compartilhada |
| T-004 | Convites/sessões | S-002/S-010 | Credenciais/sessões e UX de saída inconsistentes | HIGH | M | P0 para conta existente; P1 logout: confiança de autenticação |
| T-005 | Erros/logs | S-003 | Informação sensível em logs/respostas | HIGH | S–M | P0: caminho global, quatro testes falham |
| T-006 | TLS banco | S-004 | Identidade do banco remoto não verificada | HIGH | M | P0 antes de DB remoto produtivo |
| T-007 | Rate limit/proxy | S-006/S-012 | Limites por conta ineficazes ou bloqueio coletivo | HIGH | M | P0: autenticação e abuso dependem da integração real |
| T-008 | Edge deploy | S-005 | Homolog pode afetar produção | HIGH | M | P0 antes de operar topologia compartilhada |
| T-009 | Supply chain | S-007/apêndice C | Superfície vulnerável em dev/build/runtime | HIGH | M–L | P0 para caminhos expostos; P1 para transitivas sem caminho |
| T-010 | Auditoria transacional | B-011/S-013 | Persistência sem evidência; retry duplicado | HIGH | M–L | P0: depende de T-001 e define integridade futura |
| T-011 | Build/gates | B-006/B-007/B-012 | Checkout novo não tem baseline confiável | HIGH | M | P0: todo release depende disso |
| T-012 | Schema histórico | 0001 alterada; runner sem checksum/lock | Divergência entre ambientes | HIGH | M | P0 antes de novas migrações em ambiente compartilhado |
| T-013 | Agenda/fuso | B-013, overlap/estado | Horário incorreto/conflitos | HIGH | M–L | P0 para agenda produtiva; depende T-001 |
| T-014 | Isolamento de dados | S-009 | Erro de serviço pode cruzar relações | MEDIUM–HIGH | L | P1: validar A/B e roles antes de ampliar acesso |
| T-015 | Jobs | B-005/B-014/D-009 | ACK sem trabalho e saúde enganosa | HIGH condicional | M–L | P1; P0 se essas filas forem habilitadas no escopo aprovado |
| T-016 | NAF/outbox | O-009 | Nenhum evento de negócio entregue | MEDIUM | M–L | P2 se integração excluída; P0 se requisito de lançamento |
| T-017 | DTOs/clientes HTTP | D-001/D-005/D-006/B-010 | Drift silencioso e correções duplicadas | MEDIUM | M | P1: bloqueia manutenção consistente após T-001/T-002 |
| T-018 | UI/componentes grandes | D-002/D-003; seção 13 | Alto acoplamento e regressões | MEDIUM | L incremental | P2: refatorar depois de comportamento confiável |
| T-019 | Consultas/indicadores | B-009; listagens completas | Métrica errada e custo crescente | MEDIUM | M | P1: uso atual; paginação antes de volume elevado |
| T-020 | Órfãos/dependências não usadas | O-001–O-007, seção 9 | Ruído e superfície instalada | LOW–MEDIUM | S–M | P2: limpeza pequena não resolve bloqueadores |
| T-021 | Testes/CI | seção 16/17 | Mocks verdes não certificam integração | HIGH | M–L | P0 smoke de fluxos; P1 ampliar cobertura |
| T-022 | Operação/restore | scripts/runbooks, ausência de scheduler comprovado | Recuperação não demonstrada | HIGH | M | P0 antes de dados produtivos; evidência externa necessária |
| T-023 | Env/documentação | seções 17/19 | Setup errado e configuração divergente | MEDIUM | M | P1: atravessa todos os ambientes |
| T-024 | Retenção sensível | S-008 | Crescimento e acesso indevido a históricos | MEDIUM–HIGH | M | P1 antes de coleta ampla de mensagens/IA |
| T-025 | Governança/baseline Git | seção 18 | Estado auditado não reproduzível por commit | HIGH | M | P0: migrations/controles dependem de arquivos novos |

## 21. Cleanup Manifest

O arquivo irmão [CLEANUP_MANIFEST.md](CLEANUP_MANIFEST.md) é o inventário de decisões prévias a qualquer limpeza. Apenas O-001 entra em Safe to delete. Consolidação, refatoração, investigação e preservação possuem escopo explícito.

Todo item novo de remoção precisa entrar primeiro no manifesto, com consumidores/risco/validação. Nenhum comando de exclusão integra esta auditoria. Um gate falhando deve ser corrigido ou explicado, nunca eliminado para produzir verde.

## 22. SDLC Readiness

### BLOCKERS

1. Reconciliar contrato/adapter clínico, onboarding e typechecks; provar fluxo de entrada e agenda com dependências reais.
2. Corrigir riscos de perfil/convite, filtragem global de erros, TLS remoto e integração de rate limit/proxy.
3. Fechar atomicidade de mutações/auditoria e invariantes de agenda antes de IA ou novos canais.
4. Consolidar alterações locais em commits revisados; preservar histórico de migrations e demonstrar convergência de banco novo/existente.
5. Garantir build limpo de contratos/web/API e gates com caminhos válidos; triagem documentada de vulnerabilidades expostas.
6. Estabelecer isolamento do deployment de produção; evidência de restore e rollback em ambiente apropriado.
7. Aprovar explicitamente capacidades incluídas/excluídas do produto. Se workers, chat, Google Calendar, agente transacional ou NAF forem requisito de lançamento, suas lacunas tornam-se bloqueadoras.

### SHOULD FIX

Contratos compartilhados/DTOs, identidade fullName, logout, semântica de última consulta, paginação por tenant/período, testes web em CI, matriz de env completa, guards sem falha aberta, readiness real de workers, role do bootstrap Ansible, retenção de mensagens e governança de segredos.

### CAN DEFER

Primitives sem consumidores, refatoração visual de componentes grandes após paridade, renomeação estética de prefixos, integração NAF formalmente fora do escopo, placeholders Terraform e aposentadoria Vercel enquanto ambiente temporário for necessário e controlado.

## 23. Plano de remediação

| Wave | Objetivo e arquivos afetados | Dependências | Risco | Validação necessária | Rollback esperado |
|---|---|---|---|---|---|
| 0 — Security / Critical | S-001–S-007/S-013; identity adapter, auth/error/rate-limit/http-app, Postgres TLS, edge workflows, lockfile; reconciliar mínimo de B-001/B-002 que bloqueia qualquer validação | Snapshot preservado e escopo de capacidades aprovado | HIGH: identidade, acesso e release | Testes reais de sessão/tenant/proxy, erros sem segredo, TLS válido/inválido, dry-run edge, build/typecheck | Reverter commits/artefato conhecido; desabilitar capacidade afetada; não restaurar secret comprometido nem desfazer correção de acesso cegamente |
| 1 — Safe cleanup | O-001; medcortex-logo.png sem consumidores | Manifesto revisado e validação de referências atualizada | LOW | Hash do arquivo preservado, busca estática/config/assets e build visual | Restaurar único arquivo pelo commit |
| 2 — Duplicate consolidation | D-001–D-008: clientes HTTP, DTOs, formatadores e formulários equivalentes | Wave 0 estável; contratos de comportamento definidos | MEDIUM | Paridade de envelope/CSRF/erros/formatos, consumidores antigos e onboarding | Reverter extrações; aliases antigos durante transição |
| 3 — Architectural corrections | ClinicOperationsController/ports/adapters; SchedulingUseCases; AgentToolService; WhatsAppService; workers/outbox e health | Waves 0/2; requisito de cada capacidade | HIGH | Mesmo resultado em HTTP/agenda/canais habilitados, falhas/retries/concorrência; proibir ACK falso | Feature flags e release anterior compatível; preservar jobs/eventos pendentes |
| 4 — Database / data integrity | Migrations novas aditivas, runner, FKs/grants/roles, timezone, audit e comandos | Contratos definidos na Wave 3; backup validado antes de mudança | HIGH | Banco vazio + cópia existente, constraints A/B, checks NOT VALID, checksum, concorrência, restore | Forward fix ou restauração ensaiada com decisão de perda de dados; não editar migrations históricas nem prometer down destrutivo |
| 5 — Testing | Specs existentes, integração de API/DB, Playwright, scripts e CI | Reparos anteriores; fixtures e ambientes descartáveis | MEDIUM | Zero falhas de comportamento pendentes; gates web/API/contracts; smoke real; testes de limites e falha | Reverter infraestrutura de teste sem remover testes que expõem defeitos |
| 6 — Documentation | README, docs, OpenSpec, env examples, runbooks, manifesto | Arquitetura e comportamento já verificados | LOW | Setup reproduzido por outra pessoa; links/nomes/comandos e matriz de env conferidos | Histórico Git preserva versões; corrigir referência, sem apagar decisões antigas |
| 7 — SDLC baseline | Commit/tag revisado, CI/branch protections, evidências de deploy/restore, registro de dívida e owners | Gates anteriores aprovados e riscos residuais aceitos com responsável | MEDIUM | Checklist abaixo associado ao SHA e ambiente; aprovação técnica/operacional | Release/tag anterior conhecido, procedimento de rollback ensaiado |

Waves representam ordem de consolidação. Testes de cada correção acompanham sua própria wave; a Wave 5 fecha cobertura transversal. Não se espera até a Wave 5 para validar segurança. Não se executou nenhuma etapa de remediação.

## 24. Baseline mínima pré-SDLC proposta

A declaração de baseline suficientemente compreendida deve referenciar um SHA revisado e um conjunto de evidências, contendo:

- Arquitetura real, entrypoints, fronteiras e fluxos documentados, distinguindo capacidade disponível de fundação/reserva.
- Inventário de dependências/lockfile e triagem de advisories com exposição e responsável; versões de Node/pnpm reproduzidas.
- Código órfão e duplicação registrados no manifesto, sem inferências de descarte automático.
- Dívida técnica com prioridade justificada, escopo, responsável e critério de encerramento.
- Segurança mínima revisada: sessão, CSRF, tenant, perfis, convites, logs, TLS, rate limit, secrets e deployment.
- Schema conhecido por migrations e catálogo de ambiente; histórico imutável, constraints aplicadas e roles/grants verificados.
- Cadastro/login/convite/reset/logout, onboarding, pacientes/serviços e agenda completos; billing/mensageria/canais conforme escopo aprovado.
- Build de checkout limpo para contratos/web/API/imagens; lint não mutante; typechecks e testes mínimos verdes.
- CI com alvos corretos, testes de integração/tenant e smoke, além de análise de dependências; logs/evidências preservados.
- Branch strategy e proteção de produção efetivamente verificadas, revisões obrigatórias e promoção por artefato identificado.
- Ambientes e variáveis documentados com obrigatório/default/fallback, destino e proprietário; sem compartilhar credenciais entre ambientes.
- Deployment Vercel/VPS explicitamente conhecido; jobs, callbacks e cron associados a responsáveis e ao ambiente correto.
- Backup/restore e rollback ensaiados; readiness/alertas representando trabalho real, retenção de dados e logs definida.

**Critério final:** outra pessoa deve conseguir obter o SHA, configurar ambiente descartável com os contratos documentados, criar o schema, compilar, executar gates e percorrer os fluxos críticos sem depender de dist local, arquivos não rastreados ou conhecimento tácito.

Os apêndices abaixo são evidência detalhada do inventário, não novos pedidos de alteração.


## Apêndice A — Lista completa dos 49 sources fora do fechamento

Grafo de imports/exports, tipos incluídos; as configurações operacionais e convenções foram examinadas separadamente. Ausência no grafo significa ORPHAN/UNUSED em relação às raízes escolhidas, não BROKEN nem desnecessário. Prefixos: web = apps/medcortex-web; API = apps/medcortex-api.

| Arquivo | Uso detectado fora do runtime | Necessidade / arquitetura futura | Ação |
|---|---|---|---|
| API/src/modules/clinic-operations/domain/onboarding-state.ts | Teste unitário | Necessário para transições contratadas; integrar ao adapter | KEEP + IMPROVE |
| API/src/common/config/config.module.ts | Nenhum consumidor fora da família órfã | Alternativa DI hoje não adotada; decisão explícita | DEPRECATE condicionado |
| API/src/modules/cache/cache.keys.ts | Nenhum consumidor fora da família órfã | Contrato futuro de chaves não confirmado | INVESTIGATE |
| web/src/components/sections/IntegrationsSection.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | DEPRECATE condicionado |
| web/src/components/sections/ThemeFloatingSwitcher.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | DEPRECATE condicionado |
| web/src/components/three/EcosystemOrbit.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/three/TechSphere.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/accordion.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/alert-dialog.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/alert.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/aspect-ratio.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/badge.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/breadcrumb.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/button-group.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/calendar.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/carousel.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/collapsible.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/command.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/context-menu.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/drawer.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/empty.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/field.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/form.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/hover-card.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/input-group.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/input-otp.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/item.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/kbd.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/label.tsx | web/src/components/ui/field.tsx, web/src/components/ui/form.tsx | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/menubar.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/navigation-menu.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/pagination.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/popover.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/progress.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/radio-group.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/resizable.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/scroll-area.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/select.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/separator.tsx | web/src/components/ui/button-group.tsx, web/src/components/ui/field.tsx, web/src/components/ui/item.tsx, web/src/components/ui/sidebar.tsx | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/sidebar.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/slider.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/spinner.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/switch.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/tabs.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/textarea.tsx | web/src/components/ui/input-group.tsx | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/toggle-group.tsx | Nenhum consumidor fora da família órfã | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/components/ui/toggle.tsx | web/src/components/ui/toggle-group.tsx | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/hooks/useMobile.tsx | web/src/components/ui/sidebar.tsx | Biblioteca/reserva: decisão de produto pendente | INVESTIGATE |
| web/src/pages/Reports.tsx | Nenhum consumidor fora da família órfã | Rota antiga redirecionada; obrigação de relatórios precisa decisão | INVESTIGATE |

## Apêndice B — Dependências diretas, uma a uma

Versões abaixo vêm do lockfile; múltiplas versões podem incluir transitivas, não apenas a seleção do importador raiz. Categoria de uso e segurança são independentes; ver apêndice C. Confiança HIGH para import/configuração encontrados, MEDIUM para necessidade das declarações a investigar.

| Pacote | Declaração | Versões no lock | Evidência / classificação | Ação |
|---|---|---|---|---|
| @fullcalendar/core | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @fullcalendar/daygrid | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @fullcalendar/interaction | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @fullcalendar/list | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @fullcalendar/react | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @fullcalendar/timegrid | dependency ^6.1.20 | 6.1.20 | web/src/pages/Agenda.tsx (grafo ativo) | KEEP |
| @hookform/resolvers | dependency ^5.2.2 | 5.2.2 | web/src/components/billing/BillingCardForm.tsx (grafo ativo) | KEEP |
| @langchain/core | dependency ^1.1.48 | 1.1.48 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| @langchain/langgraph | dependency ^1.3.2 | 1.3.2 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| @nestjs/common | dependency ^11.1.19 | 11.1.19 | API/src/modules/ai-agent/application/agent-safety-policy.ts (grafo ativo) | KEEP |
| @nestjs/core | dependency ^11.1.19 | 11.1.19 | API/src/modules/capabilities/capabilities.module.ts (grafo ativo) | KEEP |
| @nestjs/platform-express | dependency ^11.1.19 | 11.1.19 | Adapter HTTP carregado pelo NestFactory | KEEP |
| @radix-ui/react-accordion | dependency ^1.2.12 | 1.2.12 | web/src/components/ui/accordion.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-alert-dialog | dependency ^1.1.15 | 1.1.15 | web/src/components/ui/alert-dialog.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-aspect-ratio | dependency ^1.1.7 | 1.1.7 | web/src/components/ui/aspect-ratio.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-avatar | dependency ^1.1.10 | 1.1.10 | web/src/components/ui/avatar.tsx (grafo ativo) | KEEP |
| @radix-ui/react-checkbox | dependency ^1.3.3 | 1.3.3 | web/src/components/ui/checkbox.tsx (grafo ativo) | KEEP |
| @radix-ui/react-collapsible | dependency ^1.1.12 | 1.1.12 | web/src/components/ui/collapsible.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-context-menu | dependency ^2.2.16 | 2.2.16 | web/src/components/ui/context-menu.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-dialog | dependency ^1.1.15 | 1.1.15 | web/src/components/ui/dialog.tsx (grafo ativo) | KEEP |
| @radix-ui/react-dropdown-menu | dependency ^2.1.16 | 2.1.16 | web/src/components/ui/dropdown-menu.tsx (grafo ativo) | KEEP |
| @radix-ui/react-hover-card | dependency ^1.1.15 | 1.1.15 | web/src/components/ui/hover-card.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-label | dependency ^2.1.7 | 2.1.7 | web/src/components/ui/form.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-menubar | dependency ^1.1.16 | 1.1.16 | web/src/components/ui/menubar.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-navigation-menu | dependency ^1.2.14 | 1.2.14 | web/src/components/ui/navigation-menu.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-popover | dependency ^1.1.15 | 1.1.15 | web/src/components/ui/popover.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-progress | dependency ^1.1.7 | 1.1.7 | web/src/components/ui/progress.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-radio-group | dependency ^1.3.8 | 1.3.8 | web/src/components/ui/radio-group.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-scroll-area | dependency ^1.2.10 | 1.2.10 | web/src/components/ui/scroll-area.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-select | dependency ^2.2.6 | 2.2.6 | web/src/components/ui/select.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-separator | dependency ^1.1.7 | 1.1.7 | web/src/components/ui/separator.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-slider | dependency ^1.3.6 | 1.3.6 | web/src/components/ui/slider.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-slot | dependency ^1.2.3 | 1.2.3 | web/src/components/ui/button.tsx (grafo ativo) | KEEP |
| @radix-ui/react-switch | dependency ^1.2.6 | 1.2.6 | web/src/components/ui/switch.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-tabs | dependency ^1.1.13 | 1.1.13 | web/src/components/ui/tabs.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-toggle | dependency ^1.1.10 | 1.1.10 | web/src/components/ui/toggle.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-toggle-group | dependency ^1.1.11 | 1.1.11 | web/src/components/ui/toggle-group.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| @radix-ui/react-tooltip | dependency ^1.2.8 | 1.2.8 | web/src/components/ui/tooltip.tsx (grafo ativo) | KEEP |
| @tanstack/react-query | dependency ^5.96.2 | 5.96.2 | web/src/hooks/useClinicCapabilities.ts (grafo ativo) | KEEP |
| @types/three | dependency ^0.183.1 | 0.183.1 | Somente tipagem de componentes three órfãos; está em dependencies | MOVE / INVESTIGATE |
| argon2 | dependency ^0.44.0 | 0.44.0 | API/src/modules/identity-access/infrastructure/postgres-identity-access.adapter.ts (grafo ativo) | KEEP |
| axios | dependency ^1.12.0 | 1.12.2 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| bullmq | dependency ^5.76.2 | 5.76.2 | API/src/modules/queues/queue.service.ts (grafo ativo) | KEEP |
| class-variance-authority | dependency ^0.7.1 | 0.7.1 | web/src/components/ui/button.tsx (grafo ativo) | KEEP |
| clsx | dependency ^2.1.1 | 2.1.1 | web/src/lib/utils.ts (grafo ativo) | KEEP |
| cmdk | dependency ^1.1.1 | 1.1.1 | web/src/components/ui/command.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| cortexos-contracts | dependency workspace:* | workspace | Imports resolvidos internamente por exports para dist | KEEP |
| embla-carousel-react | dependency ^8.6.0 | 8.6.0 | web/src/components/ui/carousel.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| framer-motion | dependency ^12.23.22 | 12.23.22 | web/src/components/clinic/OperatingHoursEditor.tsx (grafo ativo) | KEEP |
| helmet | dependency ^8.3.0 | 8.3.0 | API/src/common/http/security-headers.ts (grafo ativo) | KEEP |
| input-otp | dependency ^1.4.2 | 1.4.2 | web/src/components/ui/input-otp.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| ioredis | dependency ^5.10.1 | 5.10.1 | API/src/common/http/rate-limit.store.ts (grafo ativo) | KEEP |
| lucide-react | dependency ^0.453.0 | 0.453.0, 0.542.0 | web/src/components/app/AppErrorBanner.tsx (grafo ativo) | KEEP |
| nanoid | dependency ^5.1.5 | 3.3.11, 5.1.6 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| next-themes | dependency ^0.4.6 | 0.4.6 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| nodemailer | dependency ^8.0.9 | 8.0.9 | API/src/modules/identity-access/infrastructure/smtp-transactional-email.adapter.ts (grafo ativo) | KEEP |
| pg | dependency ^8.21.0 | 8.21.0 | API/src/modules/audit/audit.service.ts (tipagem/peer) | KEEP |
| pino | dependency ^10.3.1 | 10.3.1 | API/src/common/http/http-error.filter.ts (tipagem/peer) | KEEP |
| react | dependency ^19.2.1 | 19.2.1 | web/src/components/app/AppContainer.tsx (tipagem/peer) | KEEP |
| react-day-picker | dependency ^9.11.1 | 9.11.1 | web/src/components/ui/calendar.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| react-dom | dependency ^19.2.1 | 19.2.1 | web/src/main.tsx (grafo ativo) | KEEP |
| react-hook-form | dependency ^7.64.0 | 7.64.0 | web/src/components/billing/BillingCardForm.tsx (grafo ativo) | KEEP |
| react-resizable-panels | dependency ^3.0.6 | 3.0.6 | web/src/components/ui/resizable.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| recharts | dependency ^2.15.2 | 2.15.4 | web/src/components/ui/chart.tsx (grafo ativo) | KEEP |
| reflect-metadata | dependency ^0.2.2 | 0.2.2 | API/src/http-app.ts (grafo ativo) | KEEP |
| rxjs | dependency ^7.8.2 | 7.8.2 | API/src/common/http/response-envelope.interceptor.ts (grafo ativo) | KEEP |
| sonner | dependency ^2.0.7 | 2.0.7 | web/src/components/ui/sonner.tsx (grafo ativo) | KEEP |
| streamdown | dependency ^1.4.0 | 1.4.0 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| tailwind-merge | dependency ^3.3.1 | 3.3.1 | web/src/lib/utils.ts (grafo ativo) | KEEP |
| tailwindcss-animate | dependency ^1.0.7 | 1.0.7 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| three | dependency ^0.183.2 | 0.183.2 | web/src/components/three/EcosystemOrbit.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| vaul | dependency ^1.1.2 | 1.1.2 | web/src/components/ui/drawer.tsx (teste/config ou família órfã) | INVESTIGATE com consumidores |
| wouter | dependency ^3.3.5 | 3.7.1 | web/src/App.tsx (grafo ativo) | KEEP |
| zod | dependency ^4.4.3 | 4.4.3 | API/src/modules/ai-agent/application/agent-confirmation.ts (grafo ativo) | KEEP |
| @builder.io/vite-plugin-jsx-loc | devDependency ^0.1.1 | 0.1.1 | web/vite.config.ts (teste/config ou família órfã); peer Vite 4/5 vs Vite 7 | KEEP + IMPROVE |
| @playwright/test | devDependency ^1.62.0 | 1.62.0 | web/e2e/authenticatedAppMock.ts (teste/config ou família órfã) | KEEP |
| @tailwindcss/typography | devDependency ^0.5.15 | 0.5.19 | Nenhum @plugin/config consumidor encontrado | INVESTIGATE |
| @tailwindcss/vite | devDependency ^4.1.3 | 4.1.14 | web/vite.config.ts (teste/config ou família órfã) | KEEP |
| @types/express | devDependency ^5.0.6 | 5.0.6 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @types/google.maps | devDependency ^3.58.1 | 3.58.1 | Uso explícito do namespace não encontrado; investigar tipagem global | INVESTIGATE |
| @types/node | devDependency ^24.7.0 | 24.7.0 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @types/nodemailer | devDependency ^8.0.0 | 8.0.0 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @types/pg | devDependency ^8.20.0 | 8.20.0 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @types/react | devDependency ^19.2.1 | 19.2.1 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @types/react-dom | devDependency ^19.2.1 | 19.2.1 | Tipagem do compilador/biblioteca correspondente | KEEP |
| @vitejs/plugin-basic-ssl | devDependency ^2.1.0 | 2.3.0 | web/vite.config.ts (teste/config ou família órfã) | KEEP |
| @vitejs/plugin-react | devDependency ^5.0.4 | 5.0.4 | web/vite.config.ts (teste/config ou família órfã) | KEEP |
| add | devDependency ^2.0.6 | 2.0.6 | Sem consumidor no source/config/scripts; não encontrado | INVESTIGATE |
| autoprefixer | devDependency ^10.4.20 | 10.4.21 | Nenhuma configuração PostCSS consumidora encontrada | INVESTIGATE |
| postcss | devDependency ^8.4.47 | 8.5.6 | Build Vite transitivo; declaração direta não justificada por config própria | INVESTIGATE |
| prettier | devDependency ^3.6.2 | 3.6.2 | Script format e .prettierrc | KEEP |
| tailwindcss | devDependency ^4.1.14 | 4.1.14 | index.css:1 + plugin Vite | KEEP |
| tsx | devDependency ^4.21.0 | 4.21.0 | Loader opcional do tooling Vite; uso CLI direto não encontrado | INVESTIGATE |
| tw-animate-css | devDependency ^1.4.0 | 1.4.0 | index.css:2 | KEEP |
| typescript | devDependency 5.6.3 | 5.6.3 | Scripts tsc e três tsconfigs | KEEP |
| vite | devDependency ^7.1.7 | 5.4.20, 7.1.9 | web/vite.config.ts (teste/config ou família órfã) | KEEP |
| vitest | devDependency ^2.1.4 | 2.1.9 | API/src/common/http/edge-security-headers.spec.ts (teste/config ou família órfã) | KEEP |

## Apêndice C — Triagem pública de vulnerabilidades do lockfile

Fonte: registro npm, consulta bulk somente leitura nesta auditoria; links abaixo são os advisories retornados. Ranges e severidades são os publicados pelo registro. Não são recomendações automáticas de versão, nem prova de alcançabilidade de gadgets. A prioridade contextual é S-007/T-009. Para Vitest, a divergência de faixa entre registro e advisory do mantenedor está registrada na seção 9.

| Pacote | Versões presentes | Registros | Maior severidade publicada | Superfície a investigar |
|---|---|---:|---|---|
| @babel/core | 7.28.4 | 1 | LOW | Build/teste/transitiva; confirmar importador e caminho específico |
| @vitest/mocker | 2.1.9 | 1 | MODERATE | Build/teste/transitiva; confirmar importador e caminho específico |
| axios | 1.12.2 | 28 | HIGH | Sem uso direto; cadeia de redirects/form-data igualmente a classificar |
| baseline-browser-mapping | 2.8.13 | 1 | MODERATE | Build/teste/transitiva; confirmar importador e caminho específico |
| body-parser | 2.2.2 | 1 | LOW | Runtime Nest/Express; limite padrão, sem configuração inválida detectada |
| browserslist | 4.26.3 | 2 | HIGH | Build/teste/transitiva; confirmar importador e caminho específico |
| dompurify | 3.3.0 | 18 | MODERATE | Mermaid/streamdown sem consumidor produtivo encontrado |
| esbuild | 0.21.5, 0.25.10, 0.27.5 | 2 | MODERATE | Build/teste/transitiva; confirmar importador e caminho específico |
| fflate | 0.8.2 | 1 | MODERATE | Three órfão/tipagens; verificar cadeia exata |
| follow-redirects | 1.15.11 | 1 | MODERATE | Axios sem uso direto |
| form-data | 4.0.4 | 1 | HIGH | Axios sem uso direto |
| lodash-es | 4.17.21 | 3 | HIGH | Cadeias visuais/Markdown; verificar pacote final |
| lodash | 4.17.21 | 3 | HIGH | Recharts e outras transitivas; distinguir funções vulneráveis chamadas |
| mdast-util-to-hast | 13.2.0 | 1 | MODERATE | Cadeia Markdown/streamdown; investigar |
| mermaid | 11.12.0 | 9 | MODERATE | streamdown sem consumidor produtivo encontrado |
| multer | 2.1.1 | 5 | HIGH | Framework instalado; sem upload endpoint identificado |
| nanoid | 3.3.11, 5.1.6 | 5 | HIGH | Direto sem uso + transitivas de build; não equiparar exposição |
| nodemailer | 8.0.9 | 5 | HIGH | Runtime SMTP; apenas opções fixas e email validado; avaliar cada precondição |
| picomatch | 4.0.3 | 2 | HIGH | Build/teste/transitiva; confirmar importador e caminho específico |
| postcss | 8.5.6 | 4 | HIGH | Build/teste/transitiva; confirmar importador e caminho específico |
| qs | 6.15.1 | 3 | MODERATE | Parser HTTP/Express; revisar configuração e entrada efetiva |
| rollup | 4.52.4 | 1 | HIGH | Build/teste/transitiva; confirmar importador e caminho específico |
| tar | 7.5.1 | 13 | CRITICAL | Build: @tailwindcss/oxide → tar |
| uuid | 10.0.0, 11.1.0, 13.0.2 | 1 | MODERATE | LangGraph/Mermaid e transitivas; sem consumo direto próprio |
| vite | 5.4.20, 7.1.9 | 10 | HIGH | Dev server web + versão transitiva Vitest; --host/Windows pertinente |
| vitest | 2.1.9 | 2 | CRITICAL | Ferramenta de testes; UI/API/Browser Mode não usado aqui |
| ws | 8.20.0 | 2 | HIGH | Cadeias de dev/tooling; sem servidor WS de aplicação encontrado |

### Registros retornados, preservando pacote e faixa

| Pacote | Advisory | Severidade npm | Faixa afetada publicada |
|---|---|---|---|
| @babel/core | [GHSA-4x5r-pxfx-6jf8](https://github.com/advisories/GHSA-4x5r-pxfx-6jf8) | low | <=7.29.0 |
| @vitest/mocker | [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | moderate | >=2.1.0 <4.1.11 |
| axios | [GHSA-q8qp-cvcw-x6jj](https://github.com/advisories/GHSA-q8qp-cvcw-x6jj) | high | >=1.0.0 <1.15.2 |
| axios | [GHSA-fvcv-3m26-pcqx](https://github.com/advisories/GHSA-fvcv-3m26-pcqx) | moderate | >=1.0.0 <1.15.0 |
| axios | [GHSA-62hf-57xw-28j9](https://github.com/advisories/GHSA-62hf-57xw-28j9) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-hfxv-24rg-xrqf](https://github.com/advisories/GHSA-hfxv-24rg-xrqf) | high | >=1.0.0 <1.16.0 |
| axios | [GHSA-777c-7fjr-54vf](https://github.com/advisories/GHSA-777c-7fjr-54vf) | high | >=1.7.0 <1.16.0 |
| axios | [GHSA-p92q-9vqr-4j8v](https://github.com/advisories/GHSA-p92q-9vqr-4j8v) | high | >=1.0.0 <1.16.0 |
| axios | [GHSA-j5f8-grm9-p9fc](https://github.com/advisories/GHSA-j5f8-grm9-p9fc) | high | >=1.0.0 <1.16.0 |
| axios | [GHSA-3g43-6gmg-66jw](https://github.com/advisories/GHSA-3g43-6gmg-66jw) | high | >=1.0.0 <1.15.2 |
| axios | [GHSA-35jp-ww65-95wh](https://github.com/advisories/GHSA-35jp-ww65-95wh) | high | >=1.0.0 <1.16.0 |
| axios | [GHSA-898c-q2cr-xwhg](https://github.com/advisories/GHSA-898c-q2cr-xwhg) | moderate | >=1.0.0 <1.16.0 |
| axios | [GHSA-3p68-rc4w-qgx5](https://github.com/advisories/GHSA-3p68-rc4w-qgx5) | moderate | >=1.0.0 <1.15.0 |
| axios | [GHSA-w9j2-pvgh-6h63](https://github.com/advisories/GHSA-w9j2-pvgh-6h63) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-pmwg-cvhr-8vh7](https://github.com/advisories/GHSA-pmwg-cvhr-8vh7) | high | >=1.0.0 <1.15.1 |
| axios | [GHSA-3w6x-2g7m-8v23](https://github.com/advisories/GHSA-3w6x-2g7m-8v23) | moderate | >=1.0.0 <1.15.2 |
| axios | [GHSA-xhjh-pmcv-23jw](https://github.com/advisories/GHSA-xhjh-pmcv-23jw) | low | >=1.0.0 <1.15.1 |
| axios | [GHSA-445q-vr5w-6q77](https://github.com/advisories/GHSA-445q-vr5w-6q77) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-m7pr-hjqh-92cm](https://github.com/advisories/GHSA-m7pr-hjqh-92cm) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-5c9x-8gcm-mpgx](https://github.com/advisories/GHSA-5c9x-8gcm-mpgx) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-vf2m-468p-8v99](https://github.com/advisories/GHSA-vf2m-468p-8v99) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-pf86-5x62-jrwf](https://github.com/advisories/GHSA-pf86-5x62-jrwf) | high | >=1.0.0 <1.15.1 |
| axios | [GHSA-6chq-wfr3-2hj9](https://github.com/advisories/GHSA-6chq-wfr3-2hj9) | high | >=1.0.0 <1.15.1 |
| axios | [GHSA-xx6v-rp6x-q39c](https://github.com/advisories/GHSA-xx6v-rp6x-q39c) | moderate | >=1.0.0 <1.15.1 |
| axios | [GHSA-43fc-jf86-j433](https://github.com/advisories/GHSA-43fc-jf86-j433) | high | >=1.0.0 <=1.13.4 |
| axios | [GHSA-mmx7-hfxf-jppx](https://github.com/advisories/GHSA-mmx7-hfxf-jppx) | moderate | >=1.0.0 <1.18.0 |
| axios | [GHSA-pmv8-rq9r-6j72](https://github.com/advisories/GHSA-pmv8-rq9r-6j72) | moderate | >=1.0.0 <1.18.0 |
| axios | [GHSA-7q8q-rj6j-mhjq](https://github.com/advisories/GHSA-7q8q-rj6j-mhjq) | moderate | >=1.0.0 <1.18.0 |
| axios | [GHSA-jqh4-m9w3-8hp9](https://github.com/advisories/GHSA-jqh4-m9w3-8hp9) | moderate | >=1.7.0 <1.18.0 |
| axios | [GHSA-42h9-826w-cgv3](https://github.com/advisories/GHSA-42h9-826w-cgv3) | moderate | >=1.0.0 <1.18.0 |
| baseline-browser-mapping | [GHSA-w5vr-8v7q-w6rv](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) | moderate | >=2.0.0 <2.11.0 |
| body-parser | [GHSA-v422-hmwv-36x6](https://github.com/advisories/GHSA-v422-hmwv-36x6) | low | >=2.0.0 <2.3.0 |
| browserslist | [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) | high | <=4.28.6 |
| browserslist | [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g) | high | <=4.28.6 |
| dompurify | [GHSA-hpcv-96wg-7vj8](https://github.com/advisories/GHSA-hpcv-96wg-7vj8) | moderate | <=3.4.5 |
| dompurify | [GHSA-r47g-fvhr-h676](https://github.com/advisories/GHSA-r47g-fvhr-h676) | moderate | <=3.4.5 |
| dompurify | [GHSA-rp9w-3fw7-7cwq](https://github.com/advisories/GHSA-rp9w-3fw7-7cwq) | moderate | <=3.4.6 |
| dompurify | [GHSA-v2wj-7wpq-c8vv](https://github.com/advisories/GHSA-v2wj-7wpq-c8vv) | moderate | >=3.1.3 <=3.3.1 |
| dompurify | [GHSA-h7mw-gpvr-xq4m](https://github.com/advisories/GHSA-h7mw-gpvr-xq4m) | moderate | <3.4.0 |
| dompurify | [GHSA-crv5-9vww-q3g8](https://github.com/advisories/GHSA-crv5-9vww-q3g8) | moderate | >=1.0.10 <3.4.0 |
| dompurify | [GHSA-v9jr-rg53-9pgp](https://github.com/advisories/GHSA-v9jr-rg53-9pgp) | moderate | >=3.0.1 <3.4.0 |
| dompurify | [GHSA-c2j3-45gr-mqc4](https://github.com/advisories/GHSA-c2j3-45gr-mqc4) | low | <=3.4.11 |
| dompurify | [GHSA-cmwh-pvxp-8882](https://github.com/advisories/GHSA-cmwh-pvxp-8882) | moderate | <=3.4.10 |
| dompurify | [GHSA-vxr8-fq34-vvx9](https://github.com/advisories/GHSA-vxr8-fq34-vvx9) | low | <3.4.9 |
| dompurify | [GHSA-gvmj-g25r-r7wr](https://github.com/advisories/GHSA-gvmj-g25r-r7wr) | low | >=3.0.0 <=3.4.7 |
| dompurify | [GHSA-x4vx-rjvf-j5p4](https://github.com/advisories/GHSA-x4vx-rjvf-j5p4) | low | <=3.4.6 |
| dompurify | [GHSA-76mc-f452-cxcm](https://github.com/advisories/GHSA-76mc-f452-cxcm) | moderate | <3.4.7 |
| dompurify | [GHSA-39q2-94rc-95cp](https://github.com/advisories/GHSA-39q2-94rc-95cp) | moderate | <=3.3.3 |
| dompurify | [GHSA-cjmm-f4jc-qw8r](https://github.com/advisories/GHSA-cjmm-f4jc-qw8r) | moderate | <=3.3.1 |
| dompurify | [GHSA-cj63-jhhr-wcxv](https://github.com/advisories/GHSA-cj63-jhhr-wcxv) | moderate | <=3.3.1 |
| dompurify | [GHSA-h8r8-wccr-v5f2](https://github.com/advisories/GHSA-h8r8-wccr-v5f2) | moderate | <3.3.2 |
| dompurify | [GHSA-55q2-fjhq-7xh7](https://github.com/advisories/GHSA-55q2-fjhq-7xh7) | moderate | <=3.4.12 |
| esbuild | [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) | moderate | <=0.24.2 |
| esbuild | [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) | low | >=0.27.3 <0.28.1 |
| fflate | [GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98) | moderate | >=0.8.0 <0.8.3 |
| follow-redirects | [GHSA-r4q5-vmmm-2653](https://github.com/advisories/GHSA-r4q5-vmmm-2653) | moderate | <=1.15.11 |
| form-data | [GHSA-hmw2-7cc7-3qxx](https://github.com/advisories/GHSA-hmw2-7cc7-3qxx) | high | >=4.0.0 <4.0.6 |
| lodash-es | [GHSA-xxjr-mmjv-4gpg](https://github.com/advisories/GHSA-xxjr-mmjv-4gpg) | moderate | >=4.0.0 <=4.17.22 |
| lodash-es | [GHSA-r5fr-rjxr-66jc](https://github.com/advisories/GHSA-r5fr-rjxr-66jc) | high | >=4.0.0 <=4.17.23 |
| lodash-es | [GHSA-f23m-r3pf-42rh](https://github.com/advisories/GHSA-f23m-r3pf-42rh) | moderate | <=4.17.23 |
| lodash | [GHSA-xxjr-mmjv-4gpg](https://github.com/advisories/GHSA-xxjr-mmjv-4gpg) | moderate | >=4.0.0 <=4.17.22 |
| lodash | [GHSA-r5fr-rjxr-66jc](https://github.com/advisories/GHSA-r5fr-rjxr-66jc) | high | >=4.0.0 <=4.17.23 |
| lodash | [GHSA-f23m-r3pf-42rh](https://github.com/advisories/GHSA-f23m-r3pf-42rh) | moderate | <=4.17.23 |
| mdast-util-to-hast | [GHSA-4fh9-h7wg-q85m](https://github.com/advisories/GHSA-4fh9-h7wg-q85m) | moderate | >=13.0.0 <13.2.1 |
| mermaid | [GHSA-ghcm-xqfw-q4vr](https://github.com/advisories/GHSA-ghcm-xqfw-q4vr) | moderate | >=11.0.0-alpha.1 <=11.14.0 |
| mermaid | [GHSA-xcj9-5m2h-648r](https://github.com/advisories/GHSA-xcj9-5m2h-648r) | moderate | >=11.0.0-alpha.1 <=11.14.0 |
| mermaid | [GHSA-6m6c-36f7-fhxh](https://github.com/advisories/GHSA-6m6c-36f7-fhxh) | moderate | >=11.0.0-alpha.1 <=11.14.0 |
| mermaid | [GHSA-87f9-hvmw-gh4p](https://github.com/advisories/GHSA-87f9-hvmw-gh4p) | moderate | >=11.0.0-alpha.1 <=11.14.0 |
| mermaid | [GHSA-c4c3-pg64-4m4v](https://github.com/advisories/GHSA-c4c3-pg64-4m4v) | low | >=11.0.0-alpha.1 <11.16.1 |
| mermaid | [GHSA-6x64-9x62-f2gx](https://github.com/advisories/GHSA-6x64-9x62-f2gx) | moderate | >=11.0.0-alpha.1 <11.16.1 |
| mermaid | [GHSA-3rrr-jr9j-h3q3](https://github.com/advisories/GHSA-3rrr-jr9j-h3q3) | moderate | >=11.5.0 <11.16.1 |
| mermaid | [GHSA-2v8p-3f2j-5mp7](https://github.com/advisories/GHSA-2v8p-3f2j-5mp7) | moderate | >=11.0.0-alpha.1 <11.16.1 |
| mermaid | [GHSA-rhh3-jpg6-66xh](https://github.com/advisories/GHSA-rhh3-jpg6-66xh) | moderate | >=11.6.0 <11.16.1 |
| multer | [GHSA-72gw-mp4g-v24j](https://github.com/advisories/GHSA-72gw-mp4g-v24j) | high | >=1.0.0 <2.2.0 |
| multer | [GHSA-3p4h-7m6x-2hcm](https://github.com/advisories/GHSA-3p4h-7m6x-2hcm) | moderate | >=2.0.0-alpha.1 <2.2.0 |
| multer | [GHSA-wc9g-mqfw-jrwm](https://github.com/advisories/GHSA-wc9g-mqfw-jrwm) | high | <2.3.0 |
| multer | [GHSA-qvfw-j98x-7q72](https://github.com/advisories/GHSA-qvfw-j98x-7q72) | low | <2.3.0 |
| multer | [GHSA-535w-7cp7-47q4](https://github.com/advisories/GHSA-535w-7cp7-47q4) | high | <2.3.0 |
| nanoid | [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) | high | >=4.0.0 <5.1.16 |
| nanoid | [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) | high | <3.3.16 |
| nanoid | [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) | high | <3.3.18 |
| nanoid | [GHSA-xwg4-73v4-xw9w](https://github.com/advisories/GHSA-xwg4-73v4-xw9w) | high | >=4.0.0 <5.1.11 |
| nanoid | [GHSA-xwg4-73v4-xw9w](https://github.com/advisories/GHSA-xwg4-73v4-xw9w) | high | <3.3.12 |
| nodemailer | [GHSA-p6gq-j5cr-w38f](https://github.com/advisories/GHSA-p6gq-j5cr-w38f) | high | <=9.0.0 |
| nodemailer | [GHSA-8m3c-c648-2xjj](https://github.com/advisories/GHSA-8m3c-c648-2xjj) | moderate | <=9.1.0 |
| nodemailer | [GHSA-wmmp-3585-3rmp](https://github.com/advisories/GHSA-wmmp-3585-3rmp) | moderate | <9.1.0 |
| nodemailer | [GHSA-2x7j-588g-ccc2](https://github.com/advisories/GHSA-2x7j-588g-ccc2) | high | <9.1.0 |
| nodemailer | [GHSA-cc9r-2j5m-2m83](https://github.com/advisories/GHSA-cc9r-2j5m-2m83) | moderate | >=6.9.16 <9.1.0 |
| picomatch | [GHSA-3v7f-55p6-f55p](https://github.com/advisories/GHSA-3v7f-55p6-f55p) | moderate | >=4.0.0 <4.0.4 |
| picomatch | [GHSA-c2c7-rcm5-vvqj](https://github.com/advisories/GHSA-c2c7-rcm5-vvqj) | high | >=4.0.0 <4.0.4 |
| postcss | [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) | moderate | <=8.5.22 |
| postcss | [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) | moderate | <8.5.10 |
| postcss | [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) | high | <=8.5.11 |
| postcss | [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) | high | <=8.5.17 |
| qs | [GHSA-x5fp-wj9c-mxmx](https://github.com/advisories/GHSA-x5fp-wj9c-mxmx) | moderate | >=6.14.2 <=6.15.3 |
| qs | [GHSA-4mjr-xmp4-gh2g](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g) | moderate | >=2.2.5 <6.16.0 |
| qs | [GHSA-q8mj-m7cp-5q26](https://github.com/advisories/GHSA-q8mj-m7cp-5q26) | moderate | >=6.11.1 <=6.15.1 |
| rollup | [GHSA-mw96-cpmx-2vgc](https://github.com/advisories/GHSA-mw96-cpmx-2vgc) | high | >=4.0.0 <4.59.0 |
| tar | [GHSA-29xp-372q-xqph](https://github.com/advisories/GHSA-29xp-372q-xqph) | moderate | =7.5.1 |
| tar | [GHSA-34x7-hfp2-rc4v](https://github.com/advisories/GHSA-34x7-hfp2-rc4v) | high | <7.5.7 |
| tar | [GHSA-8qq5-rm4j-mr97](https://github.com/advisories/GHSA-8qq5-rm4j-mr97) | high | <=7.5.2 |
| tar | [GHSA-83g3-92jg-28cx](https://github.com/advisories/GHSA-83g3-92jg-28cx) | high | <7.5.8 |
| tar | [GHSA-qffp-2rhf-9h96](https://github.com/advisories/GHSA-qffp-2rhf-9h96) | high | <=7.5.9 |
| tar | [GHSA-9ppj-qmqm-q256](https://github.com/advisories/GHSA-9ppj-qmqm-q256) | high | <=7.5.10 |
| tar | [GHSA-vmf3-w455-68vh](https://github.com/advisories/GHSA-vmf3-w455-68vh) | moderate | <=7.5.15 |
| tar | [GHSA-r6q2-hw4h-h46w](https://github.com/advisories/GHSA-r6q2-hw4h-h46w) | high | <=7.5.3 |
| tar | [GHSA-w8wr-v893-vjvp](https://github.com/advisories/GHSA-w8wr-v893-vjvp) | moderate | <=7.5.17 |
| tar | [GHSA-23hp-3jrh-7fpw](https://github.com/advisories/GHSA-23hp-3jrh-7fpw) | critical | <=7.5.18 |
| tar | [GHSA-8x88-c5mf-7j5w](https://github.com/advisories/GHSA-8x88-c5mf-7j5w) | high | <=7.5.17 |
| tar | [GHSA-gvwx-54wh-qm9j](https://github.com/advisories/GHSA-gvwx-54wh-qm9j) | moderate | <=7.5.16 |
| tar | [GHSA-r292-9mhp-454m](https://github.com/advisories/GHSA-r292-9mhp-454m) | high | <=7.5.20 |
| uuid | [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq) | moderate | <11.1.1 |
| vite | [GHSA-93m4-6634-74q7](https://github.com/advisories/GHSA-93m4-6634-74q7) | moderate | >=5.2.6 <=5.4.20 |
| vite | [GHSA-93m4-6634-74q7](https://github.com/advisories/GHSA-93m4-6634-74q7) | moderate | >=7.1.0 <=7.1.10 |
| vite | [GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) | moderate | <=6.4.2 |
| vite | [GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) | moderate | >=7.0.0 <=7.3.4 |
| vite | [GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) | moderate | <=6.4.1 |
| vite | [GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) | moderate | >=7.0.0 <=7.3.1 |
| vite | [GHSA-v2wj-q39q-566r](https://github.com/advisories/GHSA-v2wj-q39q-566r) | high | >=7.1.0 <=7.3.1 |
| vite | [GHSA-p9ff-h696-f583](https://github.com/advisories/GHSA-p9ff-h696-f583) | high | >=7.0.0 <=7.3.1 |
| vite | [GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) | high | <=6.4.2 |
| vite | [GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) | high | >=7.0.0 <=7.3.4 |
| vitest | [GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp) | critical | <3.2.6 |
| vitest | [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | moderate | >=2.1.0 <4.1.11 |
| ws | [GHSA-58qx-3vcg-4xpx](https://github.com/advisories/GHSA-58qx-3vcg-4xpx) | moderate | >=8.0.0 <8.20.1 |
| ws | [GHSA-96hv-2xvq-fx4p](https://github.com/advisories/GHSA-96hv-2xvq-fx4p) | high | >=8.0.0 <8.21.0 |

## Apêndice D — Inventário completo de APIs

Confiança HIGH para registro, método e controle presente no código; MEDIUM para consumidor externo e ativação real. “Ativa” significa ligada ao código de aplicação, sem certificar que o ambiente foi implantado. Guardas de capability podem devolver 404 antes da execução; disponibilidade de provedores não foi testada.

Abreviações de autenticação: S = cookie de sessão; T = membership na clínica; G = permissão de gestão/owner conforme serviço; C = CSRF para mutação; K = capability; OP = token operacional. As quatro camadas não são intercambiáveis. Caminhos incluem parâmetros literais; prefixo /api é do adaptador/proxy, não dos decorators.

| Endpoint | Método | Consumidor conhecido | Autenticação | Responsabilidade / status | Fonte |
|---|---|---|---|---|---|
| /auth/signup | POST | authApi → Signup | Público; validação/limites | Cadastro ativo | API/src/modules/auth/http/auth.controller.ts:89 |
| /auth/bootstrap | POST | authApi export; chamador de UI não encontrado | Token bootstrap + restrições do adapter | Entrada administrativa; INVESTIGATE uso externo | API/src/modules/auth/http/auth.controller.ts:112 |
| /auth/login | POST | authApi → Login | Público; senha; limites | Ativa; S-006 | API/src/modules/auth/http/auth.controller.ts:139 |
| /auth/session | GET | AuthContext/fetchSession | S | Ativa; restauração de sessão | API/src/modules/auth/http/auth.controller.ts:185 |
| /auth/logout | POST | AuthContext/signOut | S+C | Ativa; frontend S-010 | API/src/modules/auth/http/auth.controller.ts:192 |
| /auth/invitations | POST | Admin/API; consumidor web deste path não encontrado | S+T+G+C | Sobreposição funcional com create member; INVESTIGATE consumidor | API/src/modules/auth/http/auth.controller.ts:216 |
| /auth/invitations/accept | POST | AcceptInvitation/authApi | Token de convite de uso único | Ativa; S-002 | API/src/modules/auth/http/auth.controller.ts:255 |
| /auth/password-reset/request | POST | PasswordReset/authApi | Público; validação/limites | Ativa; emissão de recuperação | API/src/modules/auth/http/auth.controller.ts:275 |
| /auth/password-reset/confirm | POST | PasswordReset/authApi | Token de recuperação de uso único | Ativa | API/src/modules/auth/http/auth.controller.ts:293 |
| /auth/sessions/:id/revoke | POST | Cliente administrativo não identificado | S+C; sessão pertence ao usuário | Aparentemente ativa; INVESTIGATE consumidor | API/src/modules/auth/http/auth.controller.ts:313 |
| /team/internal/auth/resolve | POST | Documentação; integração externa não confirmada | S; T/G se clinicId/requireManage | Resolução de acesso, sem mutação; INVESTIGATE consumidor | API/src/modules/auth/http/internal-auth.controller.ts:21 |
| /team/billing/clinics/:clinicId/subscriptions | POST | billingApi/Billing/Settings/Step8 | S+T+K+G+C | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:146 |
| /team/billing/clinics/:clinicId/subscriptions/:subscriptionId/payment-method | PUT | billingApi/Billing/Settings/Step8 | S+T+K+G+C | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:179 |
| /team/billing/clinics/:clinicId/subscriptions/:subscriptionId/cancel-renewal | POST | billingApi/Billing/Settings/Step8 | S+T+K+G+C | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:217 |
| /team/billing/clinics/:clinicId/subscription | GET | billingApi/Billing/Settings/Step8 | S+T+K | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:249 |
| /team/billing/clinics/:clinicId/payments | GET | billingApi/Billing/Settings/Step8 | S+T+K | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:263 |
| /team/billing/clinics/:clinicId/payments/:paymentId/billing-artifacts | GET | billingApi/Billing/Settings/Step8 | S+T+K | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:280 |
| /team/billing/clinics/:clinicId/payments/:paymentId | PATCH | billingApi/Billing/Settings/Step8 | S+T+K+G+C | Condicional à cobrança configurada; projeção/Asaas | API/src/modules/billing/http/billing.controller.ts:297 |
| /clinics/:clinicId/capabilities | GET | capabilitiesApi/entry gate/sidebar | S+T | Ativa; estado de capabilities | API/src/modules/capabilities/capability.controller.ts:13 |
| /clinics | GET | entry gate/Onboarding | S | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:107 |
| /clinics | POST | entry gate/Onboarding | S+C | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:112 |
| /clinics/:clinicId | GET | clinicOperationsApi/Onboarding/Settings | S+T | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:126 |
| /clinics/:clinicId | PATCH | clinicOperationsApi/Onboarding/Settings | S+T+C+G | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:131 |
| /clinics/:clinicId/onboarding/transitions | POST | clinicOperationsApi/Onboarding/Settings | S+T+C+G | BROKEN: método ausente B-001 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:140 |
| /clinics/:clinicId/services | GET | useServicesPageData/Step5/useAppointments | S+T | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:150 |
| /clinics/:clinicId/professionals | GET | useAppointments | S+T | BROKEN: método ausente B-001 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:155 |
| /clinics/:clinicId/services | POST | useServicesPageData/Step5/useAppointments | S+T+C+G | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:163 |
| /clinics/:clinicId/services/:id | PATCH | useServicesPageData/Step5/useAppointments | S+T+C+G | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:173 |
| /clinics/:clinicId/services/:id | DELETE | useServicesPageData/Step5/useAppointments | S+T+C+G | BROKEN contrato de retorno B-001 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:184 |
| /clinics/:clinicId/patients | GET | usePatientsDirectory/Patients/useAppointments | S+T | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:194 |
| /clinics/:clinicId/patients | POST | usePatientsDirectory/Patients/useAppointments | S+T+C | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:199 |
| /clinics/:clinicId/patients/:id | PATCH | usePatientsDirectory/Patients/useAppointments | S+T+C | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:209 |
| /clinics/:clinicId/patients/:id | DELETE | usePatientsDirectory/Patients/useAppointments | S+T+C | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:220 |
| /clinics/:clinicId/appointments | GET | useAppointments/Dashboard/Patients | S+T | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:230 |
| /clinics/:clinicId/appointments | POST | useAppointments/Dashboard/Patients | S+T+C | Ativa com falhas de invariantes/auditoria B-004/B-011 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:238 |
| /clinics/:clinicId/appointments/:id | PATCH | useAppointments/Dashboard/Patients | S+T+C | Ativa com falhas de invariantes/auditoria B-004/B-011 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:264 |
| /clinics/:clinicId/appointments/:id | DELETE | useAppointments/Dashboard/Patients | S+T+C | Ativa com falhas de invariantes/auditoria B-004/B-011 | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:291 |
| /clinics/:clinicId/notifications | GET | useClinicNotifications/NotificationBell | S+T | Ativa | API/src/modules/clinic-operations/http/clinic-operations.controller.ts:311 |
| /health | GET | Compose/healthcheck | Público mínimo | Ativa | API/src/modules/health/health.controller.ts:20 |
| /health/redis | GET | Operação/runbooks | OP via HealthModule | Ativa | API/src/modules/health/health.controller.ts:25 |
| /health/postgres | GET | Operação/runbooks | OP via HealthModule | Ativa | API/src/modules/health/health.controller.ts:30 |
| /health/queues | GET | Operação/runbooks | OP via HealthModule | Ativa | API/src/modules/health/health.controller.ts:35 |
| /health/workers | GET | Operação/runbooks | OP via HealthModule | Ativa; worker esperado, não heartbeat (B-014) | API/src/modules/health/health.controller.ts:43 |
| /health/diagnostics | GET | Operação/runbooks | OP via HealthModule | Ativa; worker esperado, não heartbeat (B-014) | API/src/modules/health/health.controller.ts:55 |
| /team/clinics/:clinicId/plans | GET | teamApi/Settings/TeamManagement | S+T | Ativa | API/src/modules/team/http/team.controller.ts:77 |
| /team/clinics/:clinicId/plan | PATCH | teamApi/Settings/TeamManagement | S+T+G+C | Ativa | API/src/modules/team/http/team.controller.ts:88 |
| /team/clinics/:clinicId/members | GET | teamApi/Settings/TeamManagement | S+T | Ativa | API/src/modules/team/http/team.controller.ts:116 |
| /team/clinics/:clinicId/members | POST | teamApi/Settings/TeamManagement | S+T+G+C | Ativa; convite/equipe, S-001/S-002 | API/src/modules/team/http/team.controller.ts:127 |
| /team/clinics/:clinicId/members/:memberId | PATCH | teamApi/Settings/TeamManagement | S+T+G+C | Ativa | API/src/modules/team/http/team.controller.ts:164 |
| /webhooks/meta | POST | Meta (URL externa a confirmar) | Assinatura Meta+K | Alias de ingestão WhatsApp; D-008 | API/src/modules/webhooks/http/webhooks.controller.ts:65 |
| /webhooks/evolution | POST | Evolution API | Token Evolution+K | Condicional a capability/config; externa | API/src/modules/webhooks/http/webhooks.controller.ts:84 |
| /webhooks/evolution/:eventSlug | POST | Evolution API | Token Evolution+K | Condicional a capability/config; externa | API/src/modules/webhooks/http/webhooks.controller.ts:103 |
| /webhooks/asaas | POST | Asaas | Token Asaas+K | Condicional a capability/config; externa | API/src/modules/webhooks/http/webhooks.controller.ts:127 |
| /webhooks/google-calendar | POST | Google Calendar (config externa) | Token canal Google+K | Reservada: capability implemented:false; worker placeholder | API/src/modules/webhooks/http/webhooks.controller.ts:148 |
| /whatsapp/connections/onboarding/session | POST | whatsappApi/Onboarding/Settings | S+T+G+K+C | Ativa condicional à conexão/provider | API/src/modules/whatsapp/http/whatsapp.controller.ts:139 |
| /whatsapp/connections/status | GET | whatsappApi/Onboarding/Settings | S+T+K | Ativa condicional à conexão/provider | API/src/modules/whatsapp/http/whatsapp.controller.ts:169 |
| /whatsapp/connections/onboarding/complete | POST | whatsappApi/Onboarding/Settings | S+T+G+K+C | Ativa condicional à conexão/provider | API/src/modules/whatsapp/http/whatsapp.controller.ts:182 |
| /whatsapp/meta/webhook | GET | Meta | Verify token (handshake)+K | Verificação de endpoint externo | API/src/modules/whatsapp/http/whatsapp.controller.ts:208 |
| /whatsapp/meta/webhook | POST | Meta | Assinatura Meta+K | Ingestão ativa/condicional; alias D-008 | API/src/modules/whatsapp/http/whatsapp.controller.ts:218 |
| /whatsapp/_drain | POST | Operação/script externo a confirmar | Token WHATSAPP_DRAIN_TOKEN+K | Operação privilegiada da fila SQL; agenda externa não confirmada | API/src/modules/whatsapp/http/whatsapp.controller.ts:237 |
| /whatsapp/agent/_drain | POST | Operação/script externo a confirmar | Token WHATSAPP_DRAIN_TOKEN+K | Reservada: capability ai_agent implemented:false; fila SQL | API/src/modules/whatsapp/http/whatsapp.controller.ts:261 |
| /whatsapp/messages/send | POST | Cliente API; UI Chat não envia | S+T+K+C | Envio manual autenticado; consumidor externo INVESTIGATE | API/src/modules/whatsapp/http/whatsapp.controller.ts:285 |

### Operações sem endpoint próprio

AgentToolService e SchedulingUseCases não são endpoints; não foram inventadas rotas de IA/agendamento transacional. ChatModule vazio não cria /chat HTTP. Google OAuth não possui callback backend implementado identificado. Scripts SQL, worker.main, drains e Vercel permanecem entrypoints mesmo sem import em uma página.
