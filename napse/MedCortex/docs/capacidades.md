# Capacidades de produto — MED-002

Desde 2026-07-26, o MedCortex não usa uma flag monolítica no backend nem variáveis `VITE_*` para decidir disponibilidade. O servidor calcula e autoriza estas capacidades de forma independente:

- `whatsapp_evolution`;
- `whatsapp_meta`;
- `ai_agent`;
- `chat`;
- `finance`;
- `google_oauth`;
- `google_calendar_sync`;
- `subscription_billing`.

## Decisão server-authoritative

`GET /clinics/:clinicId/capabilities` exige sessão e membership da clínica. A resposta informa ambiente, plano e o estado efetivo das oito capacidades, sem devolver credenciais.

Cada estado é calculado, em ordem, por:

1. flag independente do ambiente;
2. implementação existente;
3. configuração obrigatória presente;
4. elegibilidade do plano/entitlement;
5. saúde conhecida do provider.

Uma saúde `unhealthy` bloqueia a capacidade. `unknown` é exposta honestamente, mas não bloqueia por si só até existir um monitor do provider. Rotas de WhatsApp, billing e webhooks usam o mesmo serviço em um guard global; ocultar um item no frontend não é o controle de segurança.

## Variáveis

As flags seguem `CAPABILITY_<NOME>_ENABLED` e falham fechadas com default `false`. Providers aceitam também `CAPABILITY_<NOME>_PROVIDER_HEALTH`, com `healthy`, `unhealthy` ou `unknown`.

Os contratos completos estão em:

- `infra/env-contracts/cortexos-api.env.example`;
- `infra/env-contracts/vps-stack.env.example`.

Ativar uma flag sem implementação ou configuração não torna a capacidade disponível. OAuth Google e sincronização de calendário permanecem `not_implemented` até suas tarefas próprias; nenhum token OAuth foi criado por esta fundação.

## Frontend

O frontend valida o contrato compartilhado `cortexos-contracts/capabilities` e usa somente a resposta da API para:

- proteger rotas opcionais;
- filtrar navegação;
- decidir etapas opcionais do onboarding;
- evitar consultas a providers desativados;
- mostrar estados reais em Configurações.

O build do navegador importa o subcaminho isolado de capacidades, sem carregar os contratos Node de eventos.

## Evidência local

Em 2026-07-26:

- contrato: 9 testes aprovados;
- API: 146 testes aprovados;
- typecheck da API e do frontend aprovado;
- build do frontend aprovado;
- API compilada iniciou em Docker e respondeu `200` no health;
- endpoint autenticado devolveu as oito capacidades;
- com defaults locais, Evolution e billing responderam `404` antes de executar provider ou domínio;
- a sessão e o container descartáveis do smoke foram removidos ao final.
