## 0. Repositório novo e baseline P0

- [x] 0.1 Inventariar arquivos, hashes, licenças, `.env*`, certificados, dumps e bundle existente; executar scan de segredos sem registrar valores.
- [x] 0.2 Inicializar um repositório Git privado novo, criar `main`, primeiro commit auditado e tag `baseline-v1-audit`.
- [x] 0.3 Criar remote privado, `homolog`, CODEOWNERS, template de PR e proteção de branches com CI obrigatório e force-push desabilitado.
  - Exceção aceita pelo owner em 2026-07-25: o remote privado permanece no plano gratuito da organização; as regras estão configuradas, mas o GitHub as marca como `Not enforced` até upgrade para Team/Enterprise. PRs e ausência de force-push serão disciplina operacional, não enforcement técnico.
- [x] 0.4 Documentar convenção `feature/<dominio>-<objetivo>` e criar worktree por módulo apenas depois do gate do baseline.
- [x] 0.5 Corrigir Dockerfiles/compose para copiar `pnpm-workspace.yaml`, `packages/*` e `apps/*` antes de instalar/buildar.
- [x] 0.6 Fixar Node/pnpm de modo reproduzível e restaurar execução normal de `pnpm install --frozen-lockfile`.
- [x] 0.7 Fazer CI executar typecheck web/API/contracts, testes API/contracts, migrations, seed, build web/API e build de imagens.

## 1. Segurança, dados e release

- [x] 1.1 Adicionar FKs compostas de clínica em agendamentos para paciente, serviço e profissional; normalizar dados antes de habilitar constraints.
  - Evidência: migration `0005_appointments_tenant_integrity.sql` normaliza referências cruzadas sem apagar agendamentos, aplica três FKs compostas validadas e preserva `clinic_id` em `ON DELETE SET NULL`; o teste PostgreSQL 16 `test:tenant-migration` cobre backfill, isolamento negativo e exclusão.
- [x] 1.2 Validar schemas de create/update de serviço, paciente, consulta e equipe; impedir status, intervalos, preços e áreas inválidos.
  - Evidência: schemas Zod compartilhados cobrem create/update, removem campos não confiáveis e rejeitam modos, durações, preços, contatos, datas, status, intervalos, áreas, especialidades duplicadas e combinações incompatíveis com o papel; 13 testes negativos/positivos foram adicionados.
- [x] 1.3 Adicionar rate limiting por conta/IP em login, recuperação, convite, bootstrap e endpoints de agente/provider, com trusted proxy explícito.
  - Evidência: middleware com buckets atômicos Redis e fallback local limitado cobre IP e conta/token, usa apenas `request.ip` sob `TRUSTED_PROXY_HOPS`, emite eventos estruturados sem identificadores brutos e possui 10 testes de bloqueio, privacidade, rotas e falhas.
- [x] 1.4 Aplicar Helmet/CSP/HSTS/frame/referrer/permissions policies em API, Nginx e Vercel de homologação.
  - Evidência: Helmet protege a API com CSP estrita e HSTS fora de local; Nginx é autoritativo por ambiente sem headers duplicados; Vercel aplica CSP web somente fora de `/api`; 8 testes validam middleware e contratos de edge.
- [x] 1.5 Redigir logs, esconder detalhes internos do health público e criar diagnóstico autenticado.
  - Evidência: sanitização recursiva imutável e filtro global removem segredos, PII, mensagens e diagnósticos internos dos logs/respostas; `/health` expõe apenas liveness, enquanto subrotas e diagnóstico agregado exigem Bearer operacional separado com comparação constante e secret obrigatório fora de local; compose, CI/CD e runbooks propagam o contrato, coberto por 42 testes específicos e 81 testes da API verdes.
- [x] 1.6 Criar audit log imutável para autenticação, equipe, integrações, agenda, agente e financeiro.
  - Evidência: migration `0006_immutable_audit_log.sql` aplica append-only no PostgreSQL, cadeia SHA-256 serializada por clínica/sistema e idempotência; o serviço global redige/limita metadata e os controllers emitem eventos mínimos nos seis domínios sem payloads, credenciais, mensagens, dados clínicos ou cartões. O gate PostgreSQL está no CI, 29 testes focados cobrem persistência/emissão/privacidade/request ID e a suíte API fecha com 110 testes verdes.
- [x] 1.7 Remover da UI afirmações de 2FA, auto-logout, sync e conformidade que não tenham implementação/evidência.
  - Evidência: Configurações não apresenta mais 2FA ou logout automático fictícios e agora separa controles verificados de recursos planejados; Google Calendar permanece explicitamente indisponível e deixou de aparecer como integração ativa na landing. As alegações de criptografia ponta a ponta, “LGPD Compliance” e conformidade total foram substituídas por descrições limitadas aos controles implementados. A busca de claims proibidos ficou limpa, e typecheck e build web de produção passaram.
- [x] 1.8 Corrigir confiança SSH no CI/CD com host key fixada e promover artefato imutável; produção não deve ser buildada novamente.
  - Evidência: os quatro workflows SSH exigem `VPS_SSH_KNOWN_HOSTS`, validam host/porta e usam `StrictHostKeyChecking yes`; `Deploy Homolog` roda somente para o SHA de um CI concluído com sucesso, publica após o smoke um bundle com manifesto/checksums e imagens API/web versionadas, enquanto `Deploy Production` promove manualmente o artifact pelo run ID + SHA, verifica procedência e executa compose com `--no-build`. O gate `test:immutable-deploy`, parsing YAML e validação do compose passam localmente.
- [x] 1.9 Executar testes de isolamento multi-clínica, CSRF, sessão, reset, convites, webhooks e idempotência.
  - Evidência: 35 testes focados cobrem bloqueio cross-tenant, cookie/sessão, CSRF e origem, reset sem enumeração, convites restritos ao owner, autenticação Meta/Evolution/Asaas/Google e deduplicação de mensagens/billing; o gate PostgreSQL `test:auth-security-db` prova sessão expirada/revogada/usuário desabilitado, vínculo CSRF e consumo concorrente único de reset/convite. Reset e aceite passaram a reivindicar o token atomicamente dentro da transação. A suíte API fecha com 22 arquivos/142 testes, o teste de FKs multi-clínica e os dois gates PostgreSQL passam.
- [ ] 1.10 Executar backup/restore de PostgreSQL em homologação e registrar RPO/RTO e rollback.
  - Preparação local concluída: o gate `test:backup-restore-local` restaura em database descartável, compara checksums das 27 tabelas e assinaturas de estrutura, prova escrita/leitura e limpa os artefatos. Em 2026-07-26, backup levou 0,267 s e restore 0,572 s no dataset mínimo. O item permanece aberto até existir homologação e evidência do backup externo criptografado, RPO/RTO operacional e rollback.

## 2. Feature flags e shell de UI

- [x] 2.1 Substituir `ATIVAR_MODULOS_CONGELADOS`/`VITE_ATIVAR_MODULOS_CONGELADOS` por capacidades independentes e server-authoritative.
  - Evidência: o contrato compartilhado exige oito estados explícitos; `CapabilityService` combina flag, implementação, configuração, entitlement e saúde do provider, o endpoint autenticado valida membership e o guard bloqueia rotas de WhatsApp, billing e webhooks. A UI não lê mais flags `VITE_*`: rotas, sidebar, Settings, queries e onboarding usam a resposta da API. API (146 testes), contratos (9 testes), dois typechecks, build web e smoke Docker passaram; com defaults locais, Evolution/billing retornam 404 e OAuth/Calendar permanecem não implementados.
- [x] 2.2 Criar `AppContainer`, tokens de tipografia/espaçamento, estados padrão de botão/card e critérios responsivos.
  - Evidência: `AppContainer` passou a limitar largura, recuos e espaçamento das telas autenticadas; os tokens compartilhados cobrem escala espacial, tipografia, controles, cards e foco. Botões e cards têm estados explícitos de hover, pressionado, foco, desabilitado e movimento reduzido. O contrato responsivo está documentado a partir de 320 px e foi aplicado a Dashboard, Agenda, Pacientes, Serviços, Configurações, Assinatura e CortexAI. Typecheck e build web de produção passaram localmente.
- [x] 2.3 Tornar sidebar recolhível, adicionar navegação móvel, usar a logo existente e remover “Clinical Precision Framework”.
  - Evidência: o shell persiste localmente a preferência de sidebar expandida (`20rem`) ou recolhida (`6rem`) e ajusta o conteúdo sem sobreposição. Em telas menores que `lg`, um cabeçalho fixo abre um drawer Radix com foco contido, `Escape`, fechamento explícito e fechamento após navegação. A marca usa os ativos MedCortex existentes nos estados completo e compacto; o subtítulo legado foi removido. Nomes acessíveis, foco visível e movimento reduzido foram preservados. Typecheck e build web de produção passaram localmente.
- [x] 2.4 Incluir Financeiro abaixo de Serviços e ocultar somente capacidades realmente indisponíveis.
  - Evidência: a taxonomia canônica agora posiciona Financeiro imediatamente após Serviços, com boundary protegido `/financeiro` e redirecionamento do path legado `/relatorios`. A entrada usa exclusivamente a capacidade server-authoritative `finance`; módulos centrais permanecem visíveis e apenas itens opcionais com estado `available=false` são omitidos. Como o módulo dedicado ainda não foi implementado, o backend mantém Financeiro indisponível por implementação e não existe scaffold funcional exposto. Typecheck e build web de produção passaram localmente.
- [x] 2.5 Remover tema esmeralda e manter claro, escuro e verde floresta em storage, contexto, HTML e CSS.
  - Evidência: a política pura de tema expõe somente `light`, `dark` e `forest`; o adaptador de `localStorage` migra e regrava preferências legadas `emerald` como `forest`, inclusive por usuário. O script inicial do HTML aplica a mesma migração antes da primeira pintura, contexto e seletores compartilham uma lista canônica e o bloco CSS esmeralda foi removido. Sete testes unitários de política/persistência, typecheck e build web de produção passaram.
- [x] 2.6 Cobrir shell e temas com testes visuais/responsivos e acessibilidade por teclado.
  - Evidência: a suíte Playwright isolada por mocks de borda valida reflow e persistência da sidebar desktop, drawer mobile com todos os módulos permitidos, ocultação de capacidades indisponíveis, abertura por `Enter`, fechamento por `Escape` e retorno de foco. Os três temas canônicos têm tokens distintos e a migração `emerald` → `forest` é comprovada após reload. Duas referências visuais versionadas cobrem sidebar desktop e drawer mobile; os três cenários passaram no Chrome local.

## 3. Configurações e equipe

- [x] 3.1 Reconstruir Configurações em fluxo vertical: nome, endereço e telefone da clínica; depois assinatura, integrações, equipe, aparência e segurança, aplicar técnica de UI para deixar o card de 'Salvar alterações' como um card flutuante ao realizar alguma alteração.
  - Evidência: Configurações agora segue a hierarquia perfil da clínica → horários → assinatura SaaS → integrações → equipe → aparência → segurança. Nome, endereço, cidade, UF e telefone usam os dados reais da clínica; o cartão com CNPJ/endereço/telefone de exemplo foi removido. Normalização, validação e criação do patch residem em uma política de domínio pura, separada dos componentes. Quando há alterações, um card flutuante acessível aparece e desaparece após a persistência. Quatro testes de domínio, typecheck, build e um cenário E2E que verifica ordem, hidratação, posição flutuante e `PATCH` passaram; a suíte web fecha com quatro cenários no Chrome.
- [x] 3.2 Corrigir “Gerenciar assinatura” com rota/capacidade real e separar billing SaaS do Financeiro.
  - Evidência: “Gerenciar assinatura” só é habilitado pela capacidade server-authoritative `subscription_billing`, navega para `/billing`, e a rota web e o controller NestJS aplicam a mesma barreira. `Financeiro` permanece na capacidade independente `finance`, indisponível por implementação e sem scaffold funcional. A taxonomia imutável de auditoria agora usa o domínio `billing` e ações `billing.*` para assinatura/cobranças MedCortex; a migration forward-only `0007_separate_billing_audit_domain.sql` preserva `finance` para o futuro ledger operacional. Typechecks web/API/contratos, 8 testes de emissão de auditoria, o verificador SQL em PostgreSQL 16, build web de produção e 5 cenários E2E no Chrome passaram. O E2E cobre os estados indisponível/habilitado, a navegação real e a ausência de Financeiro quando sua capacidade está desligada.
- [ ] 3.3 Renderizar WhatsApp e Google a partir de status reais, com conectar, tentar novamente e desconectar.
- [x] 3.4 Aplicar entitlements do plano ao convite/edição de equipe no backend e frontend.
  - Evidência: uma política de domínio pura decide consumo de vagas por tipo de membro, incluindo troca de função, ausência de entitlement e limites ilimitados. Convites e edições executam essa política dentro da transação PostgreSQL, sob advisory lock por clínica, impedindo concorrência acima da cota; manter o mesmo tipo de membro não consome nova vaga. O fallback que inventava limites do plano Professional foi removido: sem entitlement real, a UI bloqueia novas vagas e mantém apenas edições que não mudam o tipo. A tela exibe o uso recebido da API, desabilita opções sem vaga e seleciona automaticamente um tipo disponível. Cinco testes da política, doze testes do adapter, typechecks/build da API e web, e cinco cenários E2E no Chrome passaram.
- [x] 3.5 Normalizar `area_id` legado e especialidades, criar enum/compatibilidade na API e corrigir o estado “Selecione primeiro”.
  - Evidência: o contrato compartilhado define as seis áreas canônicas, especialidades e aliases legados, normalizando acentos, idiomas, duplicidades e os valores históricos `clinica_geral`/`dermatologia`. API e web consomem a mesma taxonomia; a API continua aceitando apenas IDs canônicos em novas escritas e normaliza leituras antigas sem inventar áreas desconhecidas. A migration `0008_normalize_clinic_areas.sql` preserva especialidades, converte os registros existentes e instala checks `NOT VALID` que bloqueiam novos valores inválidos sem quebrar ambientes com legado ainda não inventariado; o seed também foi corrigido. O banco local foi ensaiado com rollback e depois migrado, convertendo os dois registros legados para Medicina. O estado de especialidades agora diferencia área ausente de área sem opções. Vinte e cinco testes focados, typechecks e cinco cenários E2E passaram, incluindo `medicine`/`Clinica geral` renderizados como Medicina/Clínica Geral.
- [x] 3.6 Remover texto de tela de exemplo e placeholders de segurança não funcionais.
  - Evidência: Configurações não exibe mais métrica fictícia/indisponível de armazenamento nem card de controles avançados apenas “planejados”. Segurança apresenta somente os controles efetivamente implementados e comprovados (sessões revogáveis, cookies protegidos, origem e CSRF); campos de formulário mantêm apenas rótulos e dicas operacionais reais. A varredura por textos de exemplo/simulação/placeholder não encontrou ocorrências no fluxo, e typecheck, build web de produção e os cinco E2E passaram.

## 4. Dashboard e Serviços

- [x] 4.1 Remover Exportar do Dashboard.
- [x] 4.2 Fazer “Nova consulta” abrir o mesmo formulário/caso de uso da Agenda e atualizar os dados após sucesso.
- [x] 4.3 Substituir métricas simuladas por estados reais, loading, vazio e erro.
- [x] 4.4 Verificar criar, editar e excluir Serviços com testes API/E2E, confirmação e tratamento de vínculo com consultas.
  - Evidência: Agenda persiste `service_id`; a API valida e bloqueia serviço inativo, usa o nome canônico como snapshot, contabiliza vínculos e faz exclusão lógica transacional preservando consultas históricas. A UI informa vínculos antes da confirmação. Quinze testes focados de API e o E2E de criar, editar e excluir passaram.
- [x] 4.5 Padronizar os dois módulos com o shell e componentes compartilhados.
  - Evidência: Dashboard e Serviços usam `AppContainer`, tokens/ações `cc-*`, `Skeleton` e o banner compartilhado `AppErrorBanner`. Typechecks de API/web e os nove cenários E2E no Chrome passaram.

## 5. Onboarding e WhatsApp

- [x] 5.1 Versionar a máquina de estados do onboarding e unificar os números/estados usados por API, schema e frontend.
  - Evidência: o contrato compartilhado `@medcortex/contracts/onboarding` define a versão 1 e as oito etapas; API, banco e frontend consomem o mesmo contrato. A migração `0009_version_onboarding_state.sql` foi aplicada no banco local, e testes do contrato, domínio e adapter passaram.
- [x] 5.2 Tornar transições idempotentes e atômicas; navegar apenas depois da confirmação persistida.
  - Evidência: a API expõe uma transição transacional com lock de linha, versão validada, avanço monotônico e repetição idempotente; o PATCH genérico não altera mais o progresso. O frontend aguarda a confirmação antes de navegar. Quinze testes de contrato/domínio/API e dois cenários E2E de persistência, falha e retry passaram, além dos typechecks.
- [x] 5.3 Adicionar timeout, abort, retry e tela de recuperação ao bootstrap “Retomando seu onboarding”.
  - Evidência: o bootstrap aborta requisições após dez segundos ou ao desmontar a tela, diferencia timeout de falha de rede e oferece “Tentar novamente” e saída segura. O helper possui testes de timeout/limpeza; o E2E força falha inicial e comprova a retomada da etapa persistida. Typecheck web e os três cenários E2E relacionados passaram.
- [x] 5.4 Resetar corretamente locks/refs após falha e cobrir retomada após Serviços com E2E.
  - Evidência: bootstrap e conclusão liberam seus locks em `finally`, a etapa final permanece no lugar após erro e aceita retry manual, e a retomada após Serviços abre a etapa persistida. Os cinco cenários E2E de retomada, retry, transição persistida e recuperação passaram.
- [x] 5.5 Manter a sequência canônica de oito etapas (contexto do agente na 3, prompt/personalidade na 6, WhatsApp na 7 e cobrança na 8), sem pular a configuração quando o runtime da IA estiver desligado; reativar a conexão WhatsApp independente com Evolution por QR como provider primário e exigir cartão para ativar o trial de 14 dias antes da conclusão.
- [x] 5.6 Manter Meta Cloud API em flag separada como fallback planejado da Evolution e testar assinatura HMAC/token de webhook por provider.
  - Evidência: `CapabilityService` continua avaliando `whatsapp_evolution` e `whatsapp_meta` por flags, configuração e saúde independentes; um teste dedicado cobre as duas combinações primário/fallback. Os webhooks Meta validam HMAC SHA-256 sobre o corpo bruto exato e falham sem segredo; os webhooks Evolution exigem Bearer ou header dedicado com comparação constante, rejeitando credenciais ausentes, malformadas ou conflitantes antes da persistência.
- [x] 5.7 Corrigir o envio autenticado que hoje reutiliza indevidamente o drain token interno.
  - Evidência: o envio deixou de aceitar o segredo operacional do drain e agora autentica a sessão, valida membership na clínica da mensagem e bloqueia divergência entre a clínica da mensagem e da conexão antes de acessar o provider. Cinco testes cobrem sessão válida, idempotência, ausência de sessão, drain token, acesso cross-tenant e vínculo adulterado; a suíte completa da API passou com 30 arquivos/185 testes e o typecheck ficou limpo.

## 6. Agenda e ferramentas do agente

- [x] 6.1 Tornar profissional obrigatório conforme regra do plano e persistir `professional_member_id`.
  - Evidência: a política de domínio usa o entitlement ativo com fallback para o plano desejado, atribui automaticamente o único profissional elegível no Essencial e exige seleção explícita no Professional/multimembro. Create/update persistem `professional_member_id`, rejeitam membro removido, desabilitado, secretário ou de outra clínica, preservam a FK composta de tenant e mantêm compatibilidade controlada com registros legados nulos. A API expõe profissionais ativos e a Agenda envia/exibe a seleção; os testes cobrem autoatribuição, seleção obrigatória, cross-tenant e estados inelegíveis.
- [x] 6.2 Validar disponibilidade, horário de operação, duração, sobreposição, status e timezone no backend.
  - Evidência: políticas puras validam IANA timezone, intervalo no mesmo dia, duração de 5–600 minutos e duração exata do serviço, expediente/pausa em hora local e transições monotônicas com estados terminais imutáveis. O adapter aplica as regras transacionalmente, serializa por clínica/profissional com advisory lock antes da consulta de sobreposição e considera apenas `scheduled`/`confirmed` como bloqueantes; a migration `0010` persiste o fuso e adiciona constraints de status/intervalo para novas escritas. A migration foi aplicada e inspecionada no PostgreSQL local; API typecheck e web typecheck passaram, a API fechou 31 arquivos/212 testes, o build web passou e os 17 E2E passaram, incluindo criação pela Agenda com profissional e duração canônica.
- [x] 6.3 Criar casos de uso idempotentes: consultar disponibilidade, agendar, confirmar, remarcar e cancelar.
  - Evidência: `SchedulingUseCases` oferece cinco operações estreitas e independentes de HTTP, com contexto de clínica/ator/canal, hash canônico e idempotência atômica no PostgreSQL. A migration `0011` mantém comandos concluídos imutáveis e snapshots mínimos para replay; o adapter compartilha as regras 6.1/6.2, isola o escopo do comando, trata legados nulos e não persiste notas/motivos. A migration foi aplicada e inspecionada localmente; typecheck passou e a API fechou com 33 arquivos/266 testes verdes, incluindo 54 testes específicos de casos de uso e adapter idempotente.
- [x] 6.4 Expor ferramentas estreitas do agente sobre os casos de uso, sem SQL/repository/provider direto.
  - Evidência: `AgentToolService` expõe somente cinco ferramentas de agenda com schemas Zod/JSON Schema estritos, argumentos controlados pelo modelo separados do contexto confiável e ator fixo `agent`. O módulo depende apenas de `SchedulingUseCases`, não importa provider, repository ou SQL, preserva idempotência e serializa resultados sem hashes ou linhas internas. Dezessete testes cobrem as cinco delegações, isolamento de contexto, schemas imutáveis, datas, rejeição prévia e ferramenta desconhecida; typecheck e a suíte completa da API passaram com 34 arquivos/283 testes.
- [x] 6.5 Registrar ator, canal, intenção, argumentos, resultado e idempotency key no audit log.
  - Evidência: cada ferramenta registra após execução o ator `agent`, clínica, canal, intenção, campos/referências mínimas, resultado estruturado, request ID e chave original do comando; sucesso, replay, negação e falha usam chaves de auditoria SHA-256 determinísticas e isoladas por tenant. Paciente, notas, motivo, horários, mensagens e diagnósticos não entram no evento. A migration `0012` habilitou e validou `actor_type=agent` no PostgreSQL local; 43 testes focados e a suíte completa da API passaram com 34 arquivos/292 testes.
- [x] 6.6 Implementar confirmação/handoff e impedir diagnóstico ou orientação clínica.
  - Evidência: as quatro mutações de agenda exigem confirmação humana confiável, separada dos argumentos do modelo, vinculada por SHA-256 à ferramenta e aos argumentos estritamente validados, com validade máxima de 15 minutos; disponibilidade permanece somente leitura. Negação e sucesso são auditados sem hash/timestamps da confirmação ou conteúdo privado. A política pura `AgentSafetyPolicy` bloqueia antes do modelo pedidos explícitos de diagnóstico, prescrição/dose, interpretação de exames, tratamento/conduta e avaliação de urgência, persiste o run como handoff humano e conclui o job sem resposta automática no provider; mensagens operacionais de agenda continuam permitidas e o prompt mantém uma segunda barreira. Typecheck, diff check e a suíte completa da API passaram com 37 arquivos/328 testes.
- [x] 6.7 Testar concorrência, retry de provider, replay e duplicidade ponta a ponta.
  - Evidência: testes verticais partem de `AgentToolService`, atravessam confirmação e `SchedulingUseCases` e provam execução única/replay, retry idempotente, conflito de payload e disputa de slot com no máximo um agendamento/efeito. O outbound ganhou claim PostgreSQL atômico pelo `origin_job_id`: somente o insert vencedor chama a Meta, enquanto concorrentes e retries reutilizam o registro sem envio duplicado. O verificador dedicado cria schema isolado, aplica as 12 migrations reais, repete os cenários contra PostgreSQL e remove o schema ao final; foi integrado ao CI após migrations e passou localmente. A validação real também revelou e corrigiu o uso da coluna inexistente `clinic_entitlements.created_at` para `updated_at`. Typecheck, diff check e a suíte completa passaram com 39 arquivos/334 testes.

## 7. Chat

- [x] 7.1 Criar o módulo Chat; não reutilizar a tela atual de configuração de prompt como chat.
  - Evidência: `ChatModule` foi registrado como fronteira própria no backend e a UI ganhou `/chat`, item de sidebar e capability `chat` independentes de `/cortexai`/`ai_agent`. A nova tela é um shell conversacional responsivo com região de mensagens vazia e compositor acessível, explicitamente desabilitado até a conexão do serviço; não importa `Step6AiConfig`, não inventa mensagens/status e não persiste estado no navegador. A configuração do prompt continua exclusivamente na CortexAI. A feature flag permanece desligada por padrão, mas o backend reconhece a superfície como implementada quando habilitada. API/web typechecks, build web, diff check e 40 arquivos/337 testes passaram.
- [ ] 7.2 Compartilhar o núcleo do agente e as mesmas ferramentas autorizadas do WhatsApp.
- [ ] 7.3 Permitir dúvidas operacionais e assistência ao usuário médico, com limites explícitos para conteúdo clínico.
- [ ] 7.4 Implementar histórico, estados de envio/erro, handoff, feedback e retenção.
- [ ] 7.5 Cobrir autorização, isolamento, redaction e ações de agenda originadas no Chat.

## 8. Financeiro

> Escopo registrado para workstream futuro; não iniciar neste bloco. Contas a receber/pagar, repasses do futuro plano clínica, NFS-e e relatórios condicionais estão detalhados no spec `clinic-operations-v1`.

- [ ] 8.1 Definir schema de ledger operacional separado de `subscriptions`/`billing_invoices`.
- [ ] 8.2 Implementar contas a receber/pagar, categorias, competência, vencimento, pagamento, meios dinheiro/cartão/PIX/convênio e vínculo idempotente com serviço/consulta finalizada.
- [ ] 8.3 Criar resumo, filtros e CRUD com autorização por função e plano.
- [ ] 8.4 Definir cancelamento/estorno e trilha de auditoria sem apagar lançamentos liquidados.
- [ ] 8.5 Cobrir precisão monetária, timezone, exportação futura e isolamento multi-clínica.
- [ ] 8.6 Implementar repasses médicos percentuais ou fixos somente após definir o futuro plano clínica, entitlement e regras auditáveis.
- [ ] 8.7 Especificar e implementar emissão de NFS-e por adapter fiscal/prefeitura, sem estado simulado quando não configurado.
- [ ] 8.8 Implementar fluxo de caixa e DRE somente após o workflow de pagamentos e reconciliação com Asaas.

## 9. Google OAuth e Calendar futuro

- [ ] 9.1 Implementar Authorization Code com PKCE/state de uso único, redirect URI exata e escopos mínimos.
- [ ] 9.2 Criar armazenamento cifrado server-side para tokens, metadata, expiração, rotação e revogação.
- [ ] 9.3 Garantir que tokens Google nunca sejam enviados ao browser, JWT, `localStorage`, `sessionStorage` ou logs.
- [ ] 9.4 Implementar conectar/desconectar e status real em Configurações.
- [ ] 9.5 Manter `google_calendar_sync=false`; remover “Sincronizado” e não chamar os métodos `501`.
- [ ] 9.6 Especificar sincronização e resolução de conflitos em mudança posterior antes de habilitar eventos.
- [ ] 9.7 Implementar Resend como provedor de e-mail transacional para convites, recuperação de senha e alertas de segurança, com domínio autenticado, templates versionados, idempotência, retry e segredos somente no servidor.

## 10. Landing, cookies e garantia de release

- [ ] 10.1 Criar banner/card de consentimento com categorias necessárias e opcionais, preferência persistida, reabertura e bloqueio pré-consentimento.
- [ ] 10.2 Revisar claims da landing e alinhar cada um a uma capacidade entregue/evidenciada.
- [ ] 10.3 Auto-hospedar fontes e reduzir bundle/hero; implementar code splitting com orçamento de performance.
- [ ] 10.4 Adicionar E2E dos fluxos críticos, acessibilidade, responsividade e teste visual.
- [ ] 10.5 Adicionar dependency/secret scanning, SBOM e pin de actions por SHA ao CI.
- [ ] 10.6 Manter Vercel apenas para homologação e documentar promoção imutável para produção.
- [ ] 10.7 Concluir revisão jurídica de termos, privacidade, cookies, Evolution API e tratamento de dados sensíveis.
- [ ] 10.8 Executar checklist final de go-live e rollback; nenhuma feature com estado falso pode ser promovida.
