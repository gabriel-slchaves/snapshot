# CLEANUP_MANIFEST.md

Manifesto conceitual de remediação — MedCortex — 20/09/2026.

Relacionado a [MEDCORTEX_REPOSITORY_AUDIT.md](MEDCORTEX_REPOSITORY_AUDIT.md). Snapshot de origem: HEAD 38251eb460208caec9c381754a12f0790569dbd4 mais alterações locais descritas no relatório.

**Nenhuma remoção, movimentação ou refatoração foi executada. Este manifesto não é autorização de execução.**

## Regras de utilização

1. Qualquer futura remoção deve aparecer aqui antes de ser executada, com evidência e validação.
2. Revalidar o grafo e o estado Git no momento da remediação. Novos consumidores invalidam conclusões de ausência de uso.
3. Preservar alterações locais preexistentes: 112 arquivos modificados, duas exclusões e 116 arquivos novos no início da auditoria.
4. Não editar migrations históricas para adequá-las à nova arquitetura; corrigir por novas migrations revisadas.
5. Não excluir teste por falhar, nem funcionalidade por não ter import direto. Configuração, providers, scripts, convenções e consumidores externos contam.
6. Não remover artefatos locais ignorados sem confirmar necessidade operacional/backup. Não aplicar exclusão recursiva por categoria.
7. Confiança HIGH significa evidência forte no snapshot; não significa certeza sobre todo consumidor fora do repositório.

## Safe to delete

Somente o item abaixo alcança o limiar de evidência para candidato de remoção segura. A execução fica para a remediação.

| ID | Arquivo exato | Existe / utilizado / necessário / arquitetura futura | Evidência | Confiança | Risco | Validação antes/depois | Rollback |
|---|---|---|---|---|---|---|---|
| CL-001 / O-001 | apps/medcortex-web/src/assets/medcortex-logo.png | Existe; nenhum consumidor detectado; cópia dispensável enquanto logo.png é preservado; uma representação basta | SHA-256 idêntico a apps/medcortex-web/src/assets/logo.png; ambos 200.201 bytes; imports existentes usam logo.png; sem loader por diretório/string encontrado | HIGH | LOW | Repetir busca nominal/imports/globs/config; conferir hash; build web e smoke das telas de login/cadastro/onboarding após os bloqueadores de build serem resolvidos | Restaurar o arquivo pelo commit da remoção |

O hash e o uso devem ser revalidados se o asset for substituído entre esta auditoria e a remediação. Nenhum SQL, teste, endpoint, segredo, bundle de backup ou diretório inteiro é candidato aprovado nesta seção.

## Consolidate

| ID / auditoria | Escopo exato ou família | Decisão proposta | Condição / risco / validação |
|---|---|---|---|
| CL-010 / D-001 | apps/medcortex-web/src/lib/{authApi,billingApi,clinicOperationsApi,teamApi,whatsappApi}.ts | Centralizar transporte, envelope e erro; manter clientes de domínio | MEDIUM; preservar cookies, CSRF, status, mensagem e paths; testar públicos/autenticados |
| CL-011 / D-002 | apps/medcortex-web/src/pages/Services.tsx; pages/onboarding/Step5Services.tsx; hooks/useServicesPageData.ts | Compartilhar edição/normalização de serviço comprovadamente equivalente | MEDIUM; primeiro corrigir ciclo de serviço/contratos; paridade onboarding e gestão |
| CL-012 / D-003/D-004 | pages/Billing.tsx, Settings.tsx, Patients.tsx; components/billing/{BillingScreen,BillingCardForm}.tsx; hooks/{useSettingsPageData,useOnboardingBillingStepData}.ts; onboarding/Step2ClinicLocation.tsx, Step5Services.tsx, Step6AiConfig.tsx | Consolidar formato de datas/preços/CEP/telefone por semântica | MEDIUM; máscara de edição não é validação nem simples apresentação; casos null/locale/timezone |
| CL-013 / D-005/D-006 | hooks/{useAppointments,useDashboardOverview,usePatientsDirectory}.ts; lib/billingApi.ts; API clinic-operations schemas/ports; billing/domain/billing.types.ts; packages/cortexos-contracts/src | DTOs e schemas de fronteira compartilhados | MEDIUM–HIGH; não transformar todo view model em tabela SQL universal |
| CL-014 / D-007 | API modules/auth/clinicAccess.ts; modules/identity-access/domain/identity-access.port.ts; adaptadores de sessão WhatsApp | Contrato único de membership/identidade | HIGH; resolver S-001/S-002 antes; preservar verificação de sessão/tenant |
| CL-015 / D-008 | API modules/webhooks/http/webhooks.controller.ts; modules/whatsapp/http/whatsapp.controller.ts | Compartilhar raw body, assinatura e handler Meta | HIGH; manter dois URLs até confirmar configurações externas; paridade de ACK/auditoria |
| CL-016 / D-009 | API modules/workers, modules/queues, modules/whatsapp; PostgreSQL jobs | Definir divisão de execução antes de consolidar mecanismo | HIGH; BullMQ e fila SQL possuem garantias diferentes; não eliminar dados/jobs |
| CL-017 / D-010 | .github/workflows/deploy-edge-homolog.yml e deploy-edge-production.yml | Workflow reutilizável depois de isolar/serializar edge | HIGH; autorização por ambiente e rollback de borda precisam sobreviver |
| CL-018 / D-011 | deploy/nginx/snippets/web-security-{homolog,production}.conf; vercel.json | Fonte/validação comum de política com variantes por host | MEDIUM; smoke CSP/Meta/fontes/origens em ambos ambientes |

Os nomes entre chaves representam a lista explícita da família, não um comando de remoção. Todos os itens CONSOLIDATE têm confiança HIGH quanto à repetição, MEDIUM quanto ao desenho final recomendado.

## Refactor

Nesta seção, refatoração inclui reparos necessários e mudanças de contrato, mas nenhuma foi implementada.

| ID / dívida | Arquivos afetados | Trabalho proposto | Risco / dependência |
|---|---|---|---|
| CL-020 / T-001 | API modules/clinic-operations/{http,application,domain,infrastructure}; clinic-operations.module.ts | Completar adapter e ligar transições/agendamento/invariantes | HIGH; blocker, testes reais antes de limpeza |
| CL-021 / T-002 | web/src/pages/Onboarding.tsx; pages/onboarding/Step8Billing.tsx; hooks/useOnboardingBillingStepData.ts; components/onboarding/OnboardingHeader.tsx | Reconciliar props e operação de conclusão | HIGH; depende CL-020 |
| CL-022 / T-003/T-004 | API identity-access adapter, auth service/controllers; web AuthContext | Corrigir autoridade sobre perfil, convite de conta existente, sessões e logout | SECURITY ISSUE; HIGH; testes cross-tenant e de revogação |
| CL-023 / T-005 | API common/http/http-error.filter.ts; common/observability/log-redaction.ts; logger factories | Uniformizar redator e mensagens públicas | SECURITY ISSUE; HIGH; quatro testes existentes devem passar |
| CL-024 / T-006 | API modules/persistence/postgres/{postgres.database,migrate}.ts; contratos de DB SSL | Validar certificado/CA em acesso remoto | SECURITY ISSUE; HIGH; ensaiar certificado válido e rejeição |
| CL-025 / T-007 | API http-app.ts; common/http/rate-limit.*; config.ts; billing controller; Compose/env examples | Corrigir ordem parser/limites e confiança de proxies | SECURITY ISSUE; HIGH; teste no HTTP real, não request mock isolada |
| CL-026 / T-008 | Workflows edge, deploy/nginx, runbooks | Isolar homolog/produção e serializar recurso compartilhado | SECURITY ISSUE; HIGH; sem deploy durante auditoria |
| CL-027 / T-009 | package.json; pnpm-lock.yaml; pnpm-workspace.yaml; Dockerfiles | Triar advisories e superfície runtime/build; versões compatíveis | HIGH; sem upgrades arbitrários ou audit fix automático |
| CL-028 / T-010 | API controllers que mutam e auditam; AuditService; adapters transacionais | Atomicidade e idempotência de mutação/evidência | HIGH; depende CL-020; sem apagar trilhas existentes |
| CL-029 / T-011/T-021 | package.json, Dockerfile, .github/workflows/ci.yml; tsconfigs; testes existentes | Ordenar build, corrigir guardas, incluir lint/checks adequados | MEDIUM–HIGH; checkout limpo e runtime declarado |
| CL-030 / T-012/T-014 | Runner e novas migrations; schema de integridade e roles | Convergência, checksum/lock, FKs/isolamento | HIGH; não editar nem reexecutar 0001 em banco existente |
| CL-031 / T-013/T-019 | web Agenda/useAppointments; Patients/usePatientsDirectory; adapters de listagem | Timezone, última consulta, paginação e filtros | HIGH agenda / MEDIUM métricas; testes de fusos/status/volume |
| CL-032 / T-015 | API workers/processors, worker-runtime, health.controller | Evitar ACK vazio e saúde fictícia de workers | HIGH se habilitado; definir capacidades realmente suportadas |
| CL-033 / T-017 | Consumidores de user_metadata e contratos web/API | Usar AuthUser.fullName e schemas verificáveis | MEDIUM; sem reintroduzir Supabase Auth |
| CL-034 / T-018 | Grandes páginas/hooks/componentes listados no relatório | Separar responsabilidades em extrações graduais | MEDIUM; posterior à correção funcional, sem rewrite |
| CL-035 / T-022/T-024 | infra/scripts/postgres, roles/runbooks; messaging persistence | Evidência de restore, agenda de backup e retenção de mensagens | HIGH operacional; validar fora de produção primeiro |
| CL-036 / T-023/T-025 | README, docs, OpenSpec, env-contracts, .napse; baseline Git | Documentação fiel e commits revisados | MEDIUM; preservar história e trabalho local |
| CL-037 / O-006/D-012 | API common/config/config.module.ts e imports config | Decidir DI ou módulo direto antes de remover abstração | LOW–MEDIUM; nenhuma necessidade de migração estética |
| CL-038 / config | packages/cortexos-contracts/tsconfig.build.json; API Dockerfile | Excluir *.spec.ts da emissão/distribuição | LOW; preservar source dos testes e exports |
| CL-039 / B-008 | infra/ansible/playbooks/bootstrap-vps.yml; roles/cortexos-api | Corrigir role referenciada e ambiente staging/homolog | MEDIUM; syntax-check e ambiente descartável |
| CL-040 / S-011 | .dockerignore; Dockerfiles | Excluir bundle/cache/metadados locais do contexto | MEDIUM; revisar conteúdo da imagem, não apagar arquivos locais |

## Investigate

| ID | Artefato | O que ainda precisa ser conhecido | Ação até lá |
|---|---|---|---|
| CL-050 | 49 sources do apêndice A do relatório | Consumo futuro/externo e intenção de produto; exceção onboarding-state deve ser integrado | Preservar |
| CL-051 | 40 primitives UI + useMobile | Biblioteca reservada ou estoque de template? Há consumidores externos à árvore? | Não remover por contagem de imports |
| CL-052 | Reports.tsx; IntegrationsSection.tsx; ThemeFloatingSwitcher.tsx | Relatórios/landing/tema pretendidos e substitutos aprovados | DEPRECATE condicionado ou KEEP |
| CL-053 | TechSphere.tsx; EcosystemOrbit.tsx; three/@types/three | Retorno planejado da experiência 3D? Custo do bundle versus asset atual | Decidir família inteira; @types só em dev se mantido |
| CL-054 | cliniccortex-logo.png; cliniccortex-logo-img.png | Preservação histórica de marca e origem dos assets | Preservar até decisão |
| CL-055 | config.module.ts; cache.keys.ts | Contrato DI/cache ainda planejado? | Sem remoção automática |
| CL-056 | @langchain/core, @langchain/langgraph, axios, nanoid direto, next-themes, streamdown, tailwindcss-animate, add | Ausência de consumidor confirmada no snapshot; necessidade de ferramenta/experimento não confirmada | Só remover declaração após validar intenção e lock transitivo |
| CL-057 | @tailwindcss/typography, autoprefixer, postcss direto, tsx, @types/google.maps | Consumo por tooling, plugin, tipagem global ou scripts externos | INVESTIGATE; não confundir ausência de import com inutilidade |
| CL-058 | Radix/primitives, react-day-picker, cmdk, embla-carousel-react, input-otp, react-resizable-panels, vaul | Dependência exclusiva de família órfã no snapshot | Decidir depois de CL-051 |
| CL-059 | api/[...path].js; vercel.json | Data/critério formal de aposentadoria da homolog Vercel | KEEP até desativação comprovada |
| CL-060 | Docker Compose wrappers de homolog/production/staging | Consumidores manuais, automações externas e nomenclatura oficial | KEEP conveniência até confirmar |
| CL-061 | infra/terraform/**/README.md | Necessidade real de Terraform futuro | Não interpretar placeholder como infraestrutura existente |
| CL-062 | .agent versus .codex skills | Ferramentas que exigem cada raiz | KEEP ambas enquanto consumidores distintos |
| CL-063 | .env locais, .vercel, bundle Git, logs/caches/dist/resultados | Proprietário, retenção, backup e dependência operacional | Não ler/publicar valores de secrets nem executar limpeza genérica |
| CL-064 | diretórios locais vazios tsconfig.json, tsconfig.node.json, vite.config.ts | Origem e ausência de consumidor; interferência no Vitest já constatada | Resolver artefato local em tarefa de remediação |
| CL-065 | TestimonialsSection.tsx | Origem/autorização dos nomes e métricas de marketing | Confirmar conteúdo antes de lançamento |
| CL-066 | clinic_notifications, outbox_eventos e scheduling_commands | Emissores/consumidores externos; últimas duas são fundação explícita | Não remover tabelas |
| CL-067 | /auth/bootstrap, /auth/invitations, /auth/sessions/:id/revoke, /team/internal/auth/resolve e drains | Administração/integrações externas fora do source web | Não remover endpoints sem inventário do ambiente |
| CL-068 | Snapshots WhatsApp/IA, banco real, roles/grants | Dados reais, política de acesso/retenção e controles remotos | Priorizar segurança sem presumir exposição comprovada |

## Keep

- Todas as migrations 0001–0012 e seeds: necessárias para reconstrução/evolução, ainda que parte das tabelas não tenha consumidor implementado. Preservar sequência e histórico; flags de dúvida nunca autorizam DROP.
- Testes reprovados do adapter clínico, agendamento e filtro de erros: evidenciam lacunas reais. Corrigir implementação/contrato acordado, sem reduzir testes para mascarar falha.
- domain/onboarding-state.ts e application/scheduling.*; políticas, confirmações e schemas do agente: necessários ao escopo em andamento, mesmo quando só testes chamam parte da lógica.
- Contratos em packages/cortexos-contracts, inclusive eventos NAF; não separar pacote por estética.
- Entrypoints main/index/vercel/worker/migrate/seed e o adaptador api/[...path].js enquanto consumidores operacionais existirem.
- Auth/capabilities, parâmetros SQL, middleware operacional, CSRF, hashing, criptografia, redaction e testes associados.
- Bibliotecas/primitives usadas pelo grafo ativo; ausência de import textual em @types ou platform-express não é ausência de uso.
- assets/logo.png, medcortex-logo-v2.png, medcortex-logo-img.png, medcortex-hero-brain.png e duas imagens em e2e/__screenshots__: consumidores ou convenção explícitos.
- docker/nginx.conf e deploy/nginx/nginx.conf: servidor estático interno e edge TLS têm funções distintas.
- .node-version e .nvmrc: consumidores diferentes e mesma versão; preservar paridade.
- Runbooks/scripts de backup/restore, mesmo sem cron comprovado: entradas administrativas válidas.
- Auditorias/ADRs históricos identificados por data; atualizar índices e corrigir documentação operacional sem apagar rastreabilidade.
- Código billing/WhatsApp/IA/Calendar não deve ser apagado porque o README antigo o chama congelado. O estado real é definido por bootstrap, capabilities, flags e integração.

## Ordem de execução futura e aceite

Seguir Waves 0–7 do relatório. A limpeza segura da Wave 1 não substitui os bloqueadores de segurança, compilação, persistência e operação.

Para cada PR de remediação: declarar IDs deste manifesto, arquivos exatos, comportamento anterior/posterior, evidência de consumidores, testes executados, risco residual e rollback. Ao concluir cada item, registrar o SHA e atualizar o estado aqui.

Estado de todos os itens nesta entrega: **PROPOSTO — NÃO EXECUTADO**.
