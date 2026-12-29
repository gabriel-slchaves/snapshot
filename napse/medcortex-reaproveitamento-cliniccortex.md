# ClinicCortex → MedCortex — Auditoria e Plano de Reaproveitamento

> Gerado em 2026-06-11. Baseado em leitura direta do código em `napse/cliniccortex`, `napse/cliniccortex_v1`, `napse/cortexOS` e no contexto do NAF (`naf sdk/docs/prompts/NAF_SDK_MASTER_PROMPT.md`, `.napse/`).
> Decisão base: **MedCortex = 1ª vertical pública · NAF = fábrica interna · CortexOS = núcleo compartilhado · ClinicCortex = ativo preservado.**

---

## 1. Sumário executivo

O ClinicCortex **não é protótipo descartável**: é um SaaS multi-tenant funcional com backend NestJS modular (hexagonal, ports/adapters), auth própria pós-Supabase, Postgres + Redis/BullMQ, workers, billing Asaas completo, agente IA de WhatsApp (Meta Cloud API + Evolution + Gemini) e frontend React 19 com 17 páginas e design system shadcn (53 componentes).

A recomendação central: **o MedCortex nasce como fork limpo do ClinicCortex**, com três movimentos:

1. **Cortar/congelar** o que está fora do MVP (billing Asaas, agente WhatsApp/IA, Google Calendar).
2. **Completar** o que falta para o MVP médico (vínculo profissional↔agendamento, atendimento, documentos/anotações, tarefas, auditoria).
3. **Conectar ao NAF por eventos** via outbox + HTTP, sem acoplamento de banco.

Extração para CortexOS agora: **apenas contratos de eventos**. Todo o resto fica no MedCortex até a 2ª vertical exigir (regra: *"se ainda não tenho certeza, começa no MedCortex"*).

---

## 2. Relatório de auditoria do ClinicCortex

### 2.1 Três ativos distintos

| Ativo | O que é | Veredito |
|---|---|---|
| `napse/cliniccortex` | App real: SPA Vite/React 19 + API NestJS (`cortexos-api`) + infra docker/nginx/terraform | **Base do MedCortex** |
| `napse/cliniccortex_v1` | Landing page Next.js (marketing, three.js, seções de copy) | Guardar como referência de marketing |
| `napse/cortexOS` | Experimento Docker LangGraph + OpenClaw + OpenRouter | Guardar como referência; **não é o CortexOS real** |

### 2.2 Estrutura do `cliniccortex`

```
cliniccortex/
├── src/                     # frontend SPA (Vite + React 19 + wouter + TanStack Query)
│   ├── pages/               # 17 páginas
│   ├── components/{app,billing,clinic,onboarding,settings,sections,ui,three}
│   ├── contexts/            # AuthContext, ThemeContext
│   ├── hooks/               # 13 hooks de dados por página
│   └── lib/                 # api clients (authApi, billingApi, clinicOperationsApi, teamApi, whatsappApi…)
├── cortexos-api/            # backend NestJS 11 (nome colide com o CortexOS real — renomear)
│   ├── src/modules/         # auth, clinic-operations, team, billing, messaging, whatsapp,
│   │                        # webhooks, queues, workers, cache, events, identity-access, health
│   ├── src/integrations/    # meta (crypto/graph/webhook), llm (Gemini)
│   └── sql/migrations/      # 0001_application_baseline.sql (449 linhas, baseline única)
├── supabase/migrations/     # 6 migrations legadas (WhatsApp/billing) — resquício da era Supabase
├── deploy/ + infra/         # hostinger, nginx+letsencrypt, terraform, ansible, runbooks
├── docs/                    # documentação completa, ADRs, MVP.md, event-driven-architecture.md
└── openspec/changes/        # specs de mudanças
```

### 2.3 Entidades existentes (baseline SQL)

| Grupo | Tabelas | Observação |
|---|---|---|
| Identidade | `users`, `credentials` (argon2id), `sessions` (CSRF, revogação), `invitations`, `password_reset_tokens` | Auth própria completa, madura |
| Tenant | `clinics` (com ~20 colunas de config de IA/horários/onboarding), `clinic_members` (roles `owner/doctor/secretary`, `area_id`, `specialties`, `license_code`) | Tenant = clínica. Profissional = membro com role |
| Operação | `patients`, `services`, `appointments`, `clinic_notifications` | Soft-delete + índices parciais corretos |
| Billing | `plans`, `subscriptions`, `billing_customers`, `billing_invoices`, `billing_events`, `clinic_entitlements` | Multi-gateway (Asaas), completo demais p/ MVP |
| WhatsApp | 7 tabelas `whatsapp_*` (connections, messages, jobs, agent_runs, webhook_events…) | Subsistema grande, fora do MVP |

**Lacunas para o MVP MedCortex** (não existem hoje): `attendances` (atendimento), `documents`/anotações clínicas, `tasks`/follow-up, `audit_log`, e **`appointments` não tem `professional_id`** — a agenda não vincula profissional.

### 2.4 Telas existentes

Dashboard (882 ln), Agenda (1.191 ln, FullCalendar), Patients (845), Services (752), Settings (902), Billing (782), Onboarding (818 + sub-páginas), CortexAI, Reports, Home (landing), Login, Signup, PasswordReset, AcceptInvitation, AuthCallback, WhatsAppMetaCallback, NotFound.

### 2.5 Componentes e infra de frontend reutilizáveis

- `components/ui/` — 53 componentes shadcn/radix (design system completo).
- `components/app/` — AppShell, AppSidebar, NotificationBell, ThemeSessionSync.
- `contexts/AuthContext` + `useAppEntryGate` + `entryGate.ts` — gate de entrada (auth → onboarding → app) bem resolvido.
- `lib/queryClient`, `runtimeEnvironment`, `appOrigin` — plumbing sólido.
- Hooks de dados por página (`usePatientsDirectory`, `useAppointments`, `useDashboardOverview`…).

### 2.6 Regras de negócio já implementadas

- Multi-tenancy por `clinic_id` em todas as tabelas operacionais, com membership check (`clinicAccess.ts`).
- Sessões com cookie + CSRF + revogação; convites com token hash e expiração; reset de senha.
- Limites por plano (`plans.max_doctors/max_secretaries/max_patients` + `clinic_entitlements`).
- Horário de funcionamento da clínica (turnos manhã/tarde, dias de operação, editor próprio).
- Agendamento com status, tipo (presencial/online), serviço e duração.
- Notificações de clínica com `dedupe_key` e severidade.
- Envelope de resposta HTTP, request-id, filtro de erros, validação Zod via pipe — padrão de API consistente.

### 2.7 Dependências importantes

React 19, Vite 7, Tailwind 4, NestJS 11, pg, ioredis, BullMQ, Zod 4, argon2, pino, FullCalendar, TanStack Query 5, wouter, LangChain/LangGraph (usado só no agente IA), nodemailer.

### 2.8 Problemas técnicos visíveis

1. **Páginas gigantes** (700–1.200 linhas) com lógica de negócio dentro da view.
2. **Ports fracos**: `ClinicOperationsPort` usa `Record<string, unknown>` em vez de tipos de domínio — contratos não protegem nada.
3. **`appointments` sem `professional_id`** — gap real para agenda médica.
4. **Profissional não é entidade**: é `clinic_member` com campos colados (`area_id`, `specialties`, `license_code`). Suficiente p/ MVP, mas conflate usuário↔profissional.
5. **Colisão de nomes**: o backend chama-se `cortexos-api` e existe a pasta-experimento `cortexOS` — três coisas com o mesmo nome do futuro núcleo real.
6. **Resquícios Supabase**: `supabase/migrations/` convive com `cortexos-api/sql/migrations/` (a retirada está documentada em `docs/supabase-retirement-inventory.md`, mas o diretório ficou).
7. **`clinics` é um saco de configs**: ~20 colunas de IA/onboarding/horários que deviam ser `jsonb` de settings ou tabela própria.
8. **Sem auditoria**: nenhuma tabela `audit_log`; eventos `CortexEvent` existem mas servem só às integrações (Meta/Asaas/Calendar), não ao domínio.

### 2.9 Classificação (mapa de reaproveitamento)

| Item | Classificação |
|---|---|
| Auth completa (módulo + tabelas + telas Login/Signup/Reset/Invite) | **Reaproveitar direto** |
| Multi-tenancy (`clinics`/`clinic_members` + `clinicAccess`) | **Reaproveitar direto** (tenant = clínica no MVP) |
| `patients`, `services`, `appointments` + CRUD + telas | **Reaproveitar com ajustes** (add `professional_id`, tipar ports) |
| Agenda (FullCalendar) | **Reaproveitar com ajustes** (visão por profissional) |
| Dashboard + `useDashboardOverview` | **Reaproveitar com ajustes** |
| AppShell/Sidebar/EntryGate/AuthContext | **Reaproveitar direto** |
| `components/ui` (53), ThemeContext, design tokens | **Reaproveitar direto** (extrair p/ CortexOS só na 2ª vertical) |
| Padrão HTTP (envelope, request-id, zod pipe, error filter) | **Reaproveitar direto** → futuro CortexOS |
| `CortexEvent` (events/cortex-event.ts) | **Extrair para CortexOS/shared agora** (evolui p/ contrato v2, seção 6) |
| Queues BullMQ + workers + dead-letter | **Reaproveitar com ajustes** (vira transporte do outbox) |
| Infra deploy (hostinger/nginx/terraform/ansible/runbooks) | **Reaproveitar direto** |
| Billing Asaas (módulo + 6 tabelas + telas) | **Congelar** (fora do MVP; código fica, módulo sai do bootstrap) |
| WhatsApp/IA agent (7 tabelas + Meta/Evolution/Gemini + LangGraph) | **Congelar** (ativo valioso, retorna pós-MVP via NAF) |
| Google Calendar sync | **Congelar** |
| `ClinicOperationsPort` (tipagem) | **Reescrever** (tipos de domínio + zod) |
| Onboarding (818 ln, acoplado a billing/IA) | **Reescrever parcialmente** (simplificar p/ MVP) |
| `supabase/` migrations legadas | **Descartar** (após confirmar baseline cobre tudo) |
| `cliniccortex_v1` (landing Next.js) | **Guardar como referência** (marketing MedCortex) |
| `napse/cortexOS` (experimento LangGraph/OpenClaw) | **Guardar como referência** |
| CortexAI page + config | **Congelar** |
| `docs/` (documentação completa, ADRs, MVP.md) | **Guardar como referência** (domínio destilado) |

---

## 3. O que vira CortexOS (e quando)

Regra aplicada (decisão do Gabriel, 2026-06-11):

```
Usado só pelo MedCortex            → fica no MedCortex.
Usado por Med/Psic/Nutri/VetCortex → vai para CortexOS.
Sem certeza                        → começa no MedCortex e extrai depois.
```

**Extrair AGORA (1 pacote só):**

- `packages/cortexos-contracts` — contrato de eventos vertical→NAF (seção 6) + tipos base (`TenantId`, `Marca`, envelope). Justificativa: é o único código que **dois sistemas consomem hoje** (MedCortex emite, NAF ingere). Sem contrato compartilhado, o acoplamento nasce torto.

**Candidatos marcados, mas que FICAM no MedCortex até a 2ª vertical** (anotar `// candidato-cortexos` no código):

auth, tenant/organização, usuários, roles, paciente/pessoa, agenda, atendimento, documento, tarefa, auditoria, `components/ui`, AppShell/layout, design tokens, padrão HTTP (envelope/request-id/zod), cache Redis, queues/outbox, validadores e utilitários.

Isso respeita o master prompt do NAF: *"CortexOS e verticais são extraídos depois do gate — não entram no repo do NAF"*. O CortexOS real começa como **pacotes npm dentro do monorepo medcortex**, não como repo próprio.

---

## 4. Proposta de estrutura de pastas (repo novo `medcortex`)

```
medcortex/
├── apps/
│   ├── medcortex-web/          # ex-src/ do cliniccortex (Vite SPA)
│   └── medcortex-api/          # ex-cortexos-api (NestJS) — RENOMEADO
│       └── src/modules/
│           ├── auth/                    # mantido
│           ├── tenant/                  # ex-clinic-operations (parte clinics/members)
│           ├── pacientes/               # novo recorte do clinic-operations
│           ├── profissionais/           # novo (sobre clinic_members)
│           ├── agenda/                  # appointments + professional_id
│           ├── atendimentos/            # NOVO
│           ├── documentos/              # NOVO (anotações simples)
│           ├── tarefas/                 # NOVO (tasks + follow-up)
│           ├── dashboard/               # overview operacional
│           ├── eventos/                 # outbox + publisher p/ NAF
│           ├── auditoria/               # NOVO (audit_log local)
│           └── _congelados/             # billing, whatsapp, calendar, ai-agent (fora do bootstrap)
├── packages/
│   └── cortexos-contracts/     # ÚNICO pacote compartilhado agora (eventos + tipos base)
├── infra/                      # docker, nginx, terraform (herdado)
└── docs/
```

O `naf-control-plane` e `naf-worker` **não entram aqui** — vivem no repo `naf sdk`, conforme master prompt.

---

## 5. Plano de migração ClinicCortex → MedCortex

### Fase 0 — Fork limpo (sem mudar comportamento)

1. **Manter**: tudo da coluna "reaproveitar direto" da seção 2.9.
2. **Renomear**: repo → `medcortex`; `cortexos-api/` → `apps/medcortex-api/`; `src/` → `apps/medcortex-web/`; prefixo CSS `--cc-*` mantido (rebrand visual depois); textos "ClinicCortex" → "MedCortex".
3. **Não renomear tabelas**: `clinics` continua sendo o tenant no MVP (`tenantId == clinicId`). Renomear schema agora é churn destrutivo sem ganho.
4. **Excluir**: `supabase/`, `dist/`, `.pnpm-store/`, `.codex-runtime/`, `cliniccortex_v1.lnk`.
5. **Congelar**: módulos `billing`, `whatsapp`, `integrations/{meta,evolution,gemini,google-calendar,asaas}`, `ai-agent`, processors relacionados — removidos do `app.module.ts` atrás de flag `MODULOS_CONGELADOS`, código preservado.

### Fase 1 — Completar o domínio do MVP

| Entidade | Ação |
|---|---|
| `professionals` | View/serviço sobre `clinic_members` (role `doctor`) — sem tabela nova |
| `appointments.professional_member_id` | **Migration nova** (FK p/ clinic_members) |
| `attendances` | Nova: `id, clinic_id, appointment_id, professional_member_id, patient_id, started_at, finished_at, status, summary` |
| `documents` | Nova: `id, clinic_id, patient_id, attendance_id?, author_member_id, kind('nota','documento'), title, content, created_at` |
| `tasks` | Nova: `id, clinic_id, kind('confirmacao','followup','geral'), title, due_at, status, assignee_member_id?, patient_id?, appointment_id?, origem('usuario','naf'), created_at` |
| `audit_log` | Nova: `id, clinic_id, actor_member_id?, action, entity, entity_id, diff jsonb, created_at` |
| `outbox_eventos` | Nova (seção 6) |

Reescrever `ClinicOperationsPort` quebrado em ports tipados por módulo (zod + tipos de domínio).

### Fase 2 — Rotas do MVP

Mantidas: `auth/*`, `clinics` (tenant), `team/clinics/:clinicId/*` (membros/convites), `:clinicId/patients|services|appointments` CRUD, `:clinicId/notifications`, `health`.
Novas: `:clinicId/professionals`, `:clinicId/attendances` (iniciar/finalizar), `:clinicId/documents`, `:clinicId/tasks`, `:clinicId/dashboard/overview`.
Removidas do bootstrap: `team/billing/*`, `whatsapp/*`, `webhooks/*` (exceto futuro webhook NAF, se houver).

### Fase 3 — Telas do MVP

| Tela | Origem |
|---|---|
| Login/Signup/Reset/AcceptInvitation | direto |
| Onboarding | simplificado (sem passos de billing/IA) |
| Dashboard | ajustado (tarefas pendentes, agenda do dia) |
| Agenda | ajustada (filtro/colunas por profissional) |
| Pacientes | direto |
| Profissionais | **nova** (clonar padrão da tela Patients + TeamManagementCard) |
| Atendimento | **nova** (iniciar do agendamento, anotação, finalizar) |
| Tarefas | **nova** (lista simples + concluir) |
| Settings | reduzida (sem integrações/billing) |
| Congeladas | Billing, CortexAI, Reports, WhatsAppMetaCallback |

### Fase 4 — Integração NAF (seções 6–7)

### Riscos técnicos da migração

1. Páginas gigantes tornam o ajuste da Agenda (profissional) mais caro que parece — orçar refator parcial.
2. Onboarding acoplado a billing pode quebrar o entry gate ao congelar billing — testar o fluxo signup→app cedo.
3. Congelar módulos NestJS pode deixar imports/DI órfãos — congelar por módulo inteiro, nunca por arquivo.
4. `clinics` saco-de-configs: não limpar agora, mas não adicionar mais nada lá (novas configs → `jsonb settings`).
5. Baseline SQL única já aplicada em homolog/produção do ClinicCortex — MedCortex nasce com banco novo; não compartilhar instância.

---

## 6. Contrato de eventos MedCortex → NAF

Princípios: **NAF nunca lê o banco do MedCortex**. MedCortex grava evento na própria transação (outbox) e um worker entrega ao NAF por HTTP assinado (HMAC). Idempotência ponta a ponta. Encaixa no M3 do NAF (`naf_events`, NAPSE-38).

Eventos do MVP: `patient.created`, `professional.created`, `appointment.scheduled`, `appointment.cancelled`, `attendance.started`, `attendance.finished`, `document.created`, `task.created`, `followup.required`.

```typescript
// packages/cortexos-contracts/src/evento.ts
// Contrato v2 — evolução do CortexEvent v1 já existente no ClinicCortex
// (preserva idempotencyKey/requestId, adiciona tenant/marca/ator).

export type MarcaVertical = "medcortex" | "psiccortex" | "nutricortex" | "vetcortex";

export type NomeEventoMedCortex =
  | "patient.created"
  | "professional.created"
  | "appointment.scheduled"
  | "appointment.cancelled"
  | "attendance.started"
  | "attendance.finished"
  | "document.created"
  | "task.created"
  | "followup.required";

/** Envelope canônico de evento vertical → NAF. */
export type EventoVertical<P = Record<string, unknown>> = {
  /** Nome do evento, padrão entidade.acao */
  event: NomeEventoMedCortex | (string & {});
  /** Versão do contrato do envelope */
  versao: 2;
  /** Tenant emissor (no MVP: clinicId) */
  tenantId: string;
  /** Vertical emissora */
  brand: MarcaVertical;
  /** Entidade principal afetada */
  entityId: string;
  /** Quem causou o evento (membro) ou "system" */
  actorId: string;
  /** ISO-8601 com offset */
  timestamp: string;
  /** Chave de idempotência (única por evento; o NAF descarta duplicatas) */
  idempotencyKey: string;
  /** Correlação com a request de origem */
  requestId: string;
  /** Dados específicos do evento */
  payload: P;
  metadata: {
    source: string;       // ex.: "medcortex-api"
    version: string;      // versão do schema do payload, ex.: "1.0"
    environment: "local" | "homolog" | "production";
  };
};

export function criarEvento<P>(
  entrada: Omit<EventoVertical<P>, "versao" | "timestamp" | "idempotencyKey"> & {
    idempotencyKey?: string;
  }
): EventoVertical<P> {
  return {
    ...entrada,
    versao: 2,
    timestamp: new Date().toISOString(),
    idempotencyKey: entrada.idempotencyKey ?? crypto.randomUUID(),
  };
}
```

Exemplo serializado:

```json
{
  "event": "appointment.scheduled",
  "versao": 2,
  "tenantId": "tenant_123",
  "brand": "medcortex",
  "entityId": "appt_456",
  "actorId": "user_789",
  "timestamp": "2026-06-11T18:00:00-03:00",
  "idempotencyKey": "9c2e6c1a-...",
  "requestId": "req_abc",
  "payload": {
    "patientId": "patient_001",
    "professionalId": "professional_001",
    "scheduledAt": "2026-06-12T14:00:00-03:00"
  },
  "metadata": { "source": "medcortex-api", "version": "1.0", "environment": "production" }
}
```

Transporte:

```
medcortex-api ──(mesma transação)──▶ outbox_eventos (Postgres do MedCortex)
worker outbox ──(BullMQ, retry/backoff, dead-letter)──▶ POST {NAF}/v1/events/ingest
                                                         Header: X-Napse-Signature (HMAC-SHA256)
NAF ──▶ naf_events (M3) ──▶ auditoria · observabilidade · disparo de skills/agentes
```

O lado NAF (endpoint de ingest) depende de NAPSE-38 (M3); até lá o outbox acumula sem perda.

---

## 7. Skills NAF para o MedCortex

Candidatas: (1) agendamento→tarefa de confirmação; (2) atendimento finalizado→resumo operacional; (3) cancelamento→ação de recuperação; (4) paciente criado→checagem de onboarding; (5) documento→validação de campos.

**Escolhida: Skill 1 — `confirmar-agendamento`.** Melhor relação impacto/simplicidade: ataca no-show (a dor nº 1 documentada no próprio `docs/MVP.md` do ClinicCortex), é **determinística (custo LLM zero — alinhado ao "barato por default" do NAF)**, fecha o ciclo completo evento→skill→ação→auditoria e é trivial de testar.

| Aspecto | Definição |
|---|---|
| Gatilho | `appointment.scheduled` ingerido pelo NAF |
| Entrada | Envelope v2 com `payload.patientId`, `professionalId`, `scheduledAt` |
| Ação | NAF chama `POST {medcortex}/v1/clinics/:tenantId/tasks` (API pública, token de serviço) criando task `kind=confirmacao`, `due_at = scheduledAt − 24h`, `origem=naf` |
| Saída | `{ taskId, status: "criada" \| "ignorada" }` — ignorada se consulta < 24h ou task já existe (idempotência por `idempotencyKey`) |
| Log | Execução registrada em `naf_events` + run da skill no audit do NAF; no MedCortex, `audit_log` registra `task.created` com `actor=naf` |
| Auditoria | Cadeia rastreável: `requestId` do agendamento → evento → run da skill → task criada |
| Teste | Unit: evento fake → assert do POST (transport injetado). Contrato: zod do envelope. Eval honesto: caso que DEVE falhar (evento duplicado não cria 2ª task) |
| Desacoplamento | NAF só conhece a API pública do MedCortex (nunca o banco); MedCortex não sabe que a task veio de skill — só vê `origem=naf` |

---

## 8. ClinicCortex como ativo futuro

Avaliação das 4 opções contra o código encontrado:

| Opção | Aderência |
|---|---|
| 1. Hub de gestão p/ clínicas maiores | Alta — team management, entitlements, notificações já existem |
| 2. Camada de observabilidade das verticais | Baixa — não há nada de observabilidade no código; isso é papel do NAF/control plane |
| 3. Produto interno de monitoramento | Baixa — mesmo motivo |
| **4. Enterprise/multiunidade acima do MedCortex** | **Alta — recomendada** |

**Decisão oficial (2026-06-11): ClinicCortex é ativo preservado e será transformado progressivamente em camada de gestão, observabilidade e operação das verticais de saúde da Napse; no futuro pode evoluir para hub enterprise/multiunidade para clínicas maiores. Não usar como nome do primeiro SaaS público.** A análise abaixo fundamentou a decisão (opção 4 absorvendo a 1). O que o ClinicCortex tem de mais maduro é exatamente a camada de *gestão*: times/roles/convites, planos/entitlements, billing multi-gateway, notificações com dedupe. É a matéria-prima de um tier enterprise multi-clínica em cima do MedCortex — mesma marca preservada, sem competir com o MVP. Concretamente: congelar a marca, manter o repo intacto (read-only), e registrar a decisão.

✅ **Inconsistência corrigida em 2026-06-11 (MED-011/NAPSE-49)**: master prompt, CLAUDE.md, AGENTS.md e `.napse/context/architecture.md` do NAF atualizados — ClinicCortex agora consta como **ativo preservado** (não "morto"); proibido apenas como nome em código novo. Colisão de nomes resolvida: `cortexos-api` renomeado para `medcortex-api` no fork; `napse/cortexOS` marcado como experimento arquivado (`ARQUIVADO.md`); CortexOS real começa como `cortexos-contracts` no monorepo medcortex.

---

## 9. Backlog técnico (espelhado no Linear, projeto "MedCortex — MVP vertical clínica")

* **NAPSE-MED-001 — Fork limpo: criar repo medcortex a partir do ClinicCortex**
  * Objetivo: repo novo com renomeações (medcortex-api/medcortex-web), exclusões (supabase/, dist/) e build verde.
  * Critério de aceite: `pnpm check && pnpm test:cortexos` verdes; nenhuma referência a "cliniccortex" em código ativo; ClinicCortex original intocado.
  * Arquivos/módulos: raiz do repo, package.json, tsconfigs, docker-compose.
  * Dependências: —. Risco: baixo.
* **NAPSE-MED-002 — Congelar módulos fora do MVP (billing, whatsapp, IA, calendar)**
  * Objetivo: remover do bootstrap NestJS e do router web os módulos congelados, preservando código.
  * Critério de aceite: app sobe sem Asaas/Meta/Gemini configurados; fluxo signup→onboarding→app funciona sem billing.
  * Arquivos: app.module.ts, App.tsx, entryGate.ts, Onboarding.
  * Dependências: MED-001. Risco: médio (onboarding acoplado a billing).
* **NAPSE-MED-003 — Profissional na agenda: professional_member_id em appointments + módulo profissionais**
  * Objetivo: vincular agendamento a profissional; CRUD de profissionais sobre clinic_members.
  * Critério de aceite: criar/editar agendamento exige profissional; agenda filtra por profissional.
  * Arquivos: migration nova, módulo agenda/profissionais, Agenda.tsx.
  * Dependências: MED-002. Risco: médio (Agenda.tsx tem 1.191 linhas).
* **NAPSE-MED-004 — Entidades novas: attendances, documents, tasks, audit_log**
  * Objetivo: migrations + módulos + ports tipados (zod) para atendimento, documentos, tarefas e auditoria.
  * Critério de aceite: CRUDs com testes; toda mutação grava audit_log.
  * Dependências: MED-003. Risco: baixo.
* **NAPSE-MED-005 — Telas novas: Atendimento, Tarefas, Profissionais; Dashboard ajustado**
  * Objetivo: telas do MVP sobre os módulos da MED-004, reusando ui/ e padrão Patients.
  * Critério de aceite: fluxo agendar→iniciar atendimento→anotar→finalizar→task de follow-up, ponta a ponta na UI.
  * Dependências: MED-004. Risco: baixo.
* **NAPSE-MED-006 — Pacote cortexos-contracts (envelope EventoVertical v2)**
  * Objetivo: pacote compartilhado com tipos + zod schema + criarEvento(); único código extraído agora.
  * Critério de aceite: publicado no workspace pnpm; consumido por medcortex-api; schema validado em teste.
  * Dependências: MED-001. Risco: baixo.
* **NAPSE-MED-007 — Outbox de eventos + worker de entrega ao NAF**
  * Objetivo: tabela outbox_eventos, escrita transacional nos 9 eventos do MVP, worker BullMQ com retry/backoff/dead-letter e HMAC.
  * Critério de aceite: evento gravado na mesma transação da mutação; entrega idempotente; NAF fora do ar ⇒ acumula sem perda.
  * Dependências: MED-004, MED-006. Risco: médio.
* **NAPSE-MED-008 — NAF: endpoint POST /v1/events/ingest (lado kernel)**
  * Objetivo: ingest com verificação HMAC, dedupe por idempotencyKey, persistência em naf_events.
  * Critério de aceite: duplicata não gera 2º registro; evento inválido ⇒ 422 com erro claro.
  * Dependências: NAPSE-38 (M3 naf_events) + MED-006. Risco: médio (sequenciamento com o plano M1–M7 do NAF).
* **NAPSE-MED-009 — Skill confirmar-agendamento no NAF**
  * Objetivo: primeira skill: appointment.scheduled ⇒ task de confirmação via API do MedCortex (token de serviço).
  * Critério de aceite: e2e com NAF + MedCortex locais; eval que reprova em duplicata; zero chamada LLM.
  * Dependências: MED-007, MED-008. Risco: baixo.
* **NAPSE-MED-010 — Rebrand MedCortex (textos, tokens, landing)**
  * Objetivo: identidade MedCortex no web app; landing reaproveitando seções do cliniccortex_v1.
  * Critério de aceite: nenhuma menção visual a ClinicCortex no produto.
  * Dependências: MED-005. Risco: baixo.
* **NAPSE-MED-011 — Atualizar glossário (ClinicCortex preservado) e resolver colisão de nomes CortexOS**
  * Objetivo: corrigir master prompt + Notion: ClinicCortex "congelado/reservado" (não "morto"); renomear referências cortexos-api; marcar napse/cortexOS como experimento arquivado.
  * Critério de aceite: glossário consistente nas 3 fontes (master prompt, Notion, Linear).
  * Dependências: —. Risco: baixo.
* **NAPSE-MED-012 — Hardening do MVP: testes de tenant isolation e fluxo e2e**
  * Objetivo: testes garantindo que nenhuma rota vaza dados entre clínicas; smoke e2e do fluxo principal.
  * Critério de aceite: suíte verde no CI; tentativa de acesso cruzado ⇒ 403 testado por rota.
  * Dependências: MED-005. Risco: médio.

## 10. Ordem recomendada de implementação

```
MED-011 (glossário — destrava nomes)
→ MED-001 → MED-002 → MED-003 → MED-004 → MED-005
                    ↘ MED-006 → MED-007 ↘
                               MED-008 → MED-009
→ MED-010 → MED-012
```

Paralelizável: trilha de produto (003–005) e trilha de eventos (006–008) após MED-002.

## 11. Riscos e inconsistências do caminho atual

1. **Glossário NAF diz "ClinicCortex morto"** vs decisão de preservar — corrigir antes de qualquer código (MED-011).
2. **Tripla colisão "CortexOS"** (backend do ClinicCortex, pasta-experimento, núcleo futuro) — risco alto de confusão entre agentes.
3. **Sequenciamento com o NAF**: o ingest (MED-008) depende do M3 (NAPSE-38). Se o MedCortex andar mais rápido, o outbox segura — mas a skill (MED-009) só fecha após M3/M4.
4. **Tentação de extrair cedo**: o código já tem cara de plataforma (ports/adapters). A regra "começa no MedCortex" precisa ser aplicada ativamente nos reviews.
5. **Onboarding/entry gate acoplado a billing** — maior risco de quebra silenciosa do MVP.
6. **Banco compartilhado**: ClinicCortex tem homolog/produção vivos; MedCortex deve nascer com instância própria (nunca migrar por cima).
7. **Escopo**: WhatsApp é o maior ativo do ClinicCortex e a maior tentação de escopo; ele volta **depois** do MVP, via NAF (eventos), não embutido.
