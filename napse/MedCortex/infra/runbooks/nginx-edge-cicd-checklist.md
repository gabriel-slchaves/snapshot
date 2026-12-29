# Checklist de homologacao: Nginx Edge + Certbot + CI/CD

Este runbook e o caminho operacional canonico para homologar a migracao do edge proxy legado para Nginx e promover para producao.

## 1. Antes do commit

- Revisar o diff e garantir que a migracao inclui apenas Nginx, Certbot, workflows, compose, IaC e documentacao relacionada.
- Confirmar que nao ha proxy legado versionado fora de `deploy/nginx`.
- Confirmar que `docs/cliniccortex-documentacao-completa.md` continua sendo a fonte principal.
- Nao versionar `.env`, `.env.local`, `.env.homolog` ou `.env.production`.
- Rotacionar secrets que tenham passado por maquina local ou historico Git antes de go-live.

## 2. Branches e GitHub

- `feature/*`: desenvolvimento e PR, sem deploy automatico.
- `homolog`: o `Deploy Homolog` inicia somente depois que o workflow `CI` desse SHA termina com sucesso; em seguida cria o release imutavel e faz o deploy automatico de homologacao.
- `main`: CI e aprovacao do codigo; o deploy de producao e uma promocao manual do release que passou por homologacao.

Antes de depender dos workflows, configurar:

- GitHub Environments: `homolog`, `production`, `edge-homolog` e `edge-production`.
- `production` e `edge-production` devem exigir approval manual.
- Secrets de edge em `edge-homolog` e `edge-production`: `VPS_HOST`, `VPS_PORT`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_SSH_KNOWN_HOSTS`, `VPS_PUBLIC_IP`, `ACME_EMAIL`.
- Secrets de aplicacao em `homolog` e `production`: `VPS_HOST`, `VPS_PORT`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_SSH_KNOWN_HOSTS`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `AUTH_BOOTSTRAP_TOKEN`, `OPS_DIAGNOSTICS_TOKEN`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `REDIS_PASSWORD`, `META_APP_ID`, `META_APP_SECRET`, `META_EMBEDDED_SIGNUP_CONFIG_ID`, `META_EMBEDDED_SIGNUP_REDIRECT_URI`, `META_WEBHOOK_VERIFY_TOKEN`, `META_WEBHOOK_APP_SECRET`, `WHATSAPP_TOKEN_ENCRYPTION_KEY`, `WHATSAPP_DRAIN_TOKEN`, `GEMINI_API_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, `GOOGLE_CALENDAR_WEBHOOK_TOKEN`.
- `/opt/cliniccortex/env/homolog.env` e `/opt/cliniccortex/env/production.env` sao artefatos gerados pelos workflows, com backup timestampado e `chmod 600`.

### Fixacao da host key SSH

Obter a chave publica do host por um canal administrativo confiavel, fora do workflow. Conferir o fingerprint com o exibido no painel/console da VPS e somente depois gravar a linha completa de `known_hosts` no secret `VPS_SSH_KNOWN_HOSTS`.

- Porta SSH `22`: a linha deve comecar com o valor de `VPS_HOST`.
- Porta SSH diferente de `22`: a linha deve comecar com `[VPS_HOST]:VPS_PORT`.
- Manter todas as chaves publicas vigentes durante uma rotacao planejada.
- Alteracao inesperada de host key deve interromper o deploy; nunca substituir o secret antes de investigar e validar o novo fingerprint por canal independente.

Os workflows usam `StrictHostKeyChecking yes`, um arquivo `known_hosts` exclusivo e verificam se host e porta esperados existem no secret. Eles nao coletam nem aceitam uma chave apresentada durante o deploy.

## 3. CI obrigatorio

O workflow `CI` precisa passar com:

- `pnpm check`;
- `pnpm check:cortexos`;
- `pnpm test:immutable-deploy`;
- protecao contra `.env*` versionado;
- compose homolog;
- compose production;
- compose edge;
- `nginx -t` com certificados temporarios.

Nao avance para VPS se o CI falhar.

O workflow tambem falha se `.env`, `.env.local`, `.env.homolog` ou `.env.production` estiverem rastreados pelo Git.

## 4. Preflight da VPS

Confirmar:

- Docker e Docker Compose instalados.
- Firewall publico limitado a `22`, `80`, `443`.
- DNS dos oito hosts apontando para `VPS_PUBLIC_IP`:
  - `hml-cliniccortex.com.br`;
  - `hml-app.cliniccortex.com.br`;
  - `wa-hml.cliniccortex.com.br`;
  - `cliniccortex.com.br`;
  - `www.cliniccortex.com.br`;
  - `app.cliniccortex.com.br`;
  - `wa.cliniccortex.com.br`;
  - `adm.cliniccortex.com.br`.
- Qualquer proxy antigo parado/removido antes do Nginx assumir `80/443`.
- Diretorios existentes:
  - `/opt/cliniccortex/edge`;
  - `/opt/cliniccortex/apps/homolog`;
  - `/opt/cliniccortex/apps/production`;
  - `/opt/cliniccortex/env`;
  - `/opt/cliniccortex/certbot/www`;
  - `/opt/cliniccortex/letsencrypt`;
  - `/opt/cliniccortex/logs/nginx/homolog`;
  - `/opt/cliniccortex/logs/nginx/production`.

## 5. Edge homolog com Certbot staging

Rodar workflow manual `Deploy Edge Homolog`:

- `init_certificates=true`;
- `certbot_staging=true`.

Validar:

- `/opt/cliniccortex/edge` sincronizado;
- `nginx-edge` subiu;
- `nginx -t` passou;
- certificados staging emitidos;
- Nginx recarregou;
- caminho local de ACME challenge respondeu via Nginx com Host headers de homologacao/producao.

O workflow falha se identificar proxy legado ou proxy legado ainda rodando antes do `nginx-edge`.

## 6. HTTP 80 e ACME challenge

Criar arquivo de teste em `/opt/cliniccortex/certbot/www/.well-known/acme-challenge/`.

Validar publicamente:

```bash
curl -f http://wa-hml.cliniccortex.com.br/.well-known/acme-challenge/<arquivo>
curl -f http://hml-cliniccortex.com.br/.well-known/acme-challenge/<arquivo>
curl -f http://wa-hml.cliniccortex.com.br/health/proxy
```

## 7. Stack homolog

Rodar `Deploy Homolog` ou comando equivalente.

O workflow gera `/opt/cliniccortex/env/homolog.env` a partir dos GitHub Environment secrets, salva backup do env anterior em `/opt/cliniccortex/env/backups/` e aplica `chmod 600` antes de subir os containers.

O mesmo run cria um artifact GitHub `medcortex-release-<SHA>` com:

- imagem da API;
- imagens web de homologacao e producao, ambas compiladas do mesmo SHA;
- compose de deploy;
- `release-manifest.json` com SHA, run ID do CI e run ID do deploy de homologacao;
- `SHA256SUMS` cobrindo todos os itens promovidos.

O artifact so e publicado depois que o deploy e os health checks de homologacao terminam com sucesso. Registrar o run ID e o SHA exibidos pelo run aprovado. A VPS recebe apenas as imagens de homologacao e executa o compose com `--no-build`.

Validar containers:

- `app-hml`;
- `cortexos-api-hml`;
- `redis-hml`;
- `worker-* hml`.

Validar dentro do container:

```bash
docker compose --env-file /opt/cliniccortex/env/homolog.env -f deploy/hostinger/docker-compose.yml exec -T cortexos-api wget -qO- http://127.0.0.1:3002/health
docker compose --env-file /opt/cliniccortex/env/homolog.env -f deploy/hostinger/docker-compose.yml exec -T cortexos-api sh -c 'wget --header="Authorization: Bearer $OPS_DIAGNOSTICS_TOKEN" -qO- http://127.0.0.1:3002/health/redis'
docker compose --env-file /opt/cliniccortex/env/homolog.env -f deploy/hostinger/docker-compose.yml exec -T cortexos-api sh -c 'wget --header="Authorization: Bearer $OPS_DIAGNOSTICS_TOKEN" -qO- http://127.0.0.1:3002/health/queues'
docker compose --env-file /opt/cliniccortex/env/homolog.env -f deploy/hostinger/docker-compose.yml exec -T cortexos-api sh -c 'wget --header="Authorization: Bearer $OPS_DIAGNOSTICS_TOKEN" -qO- http://127.0.0.1:3002/health/diagnostics'
```

O workflow tambem recarrega o `nginx-edge` e valida localmente, via Host header, `hml-cliniccortex.com.br`, `hml-app.cliniccortex.com.br` e `wa-hml.cliniccortex.com.br/health`.

## 8. Hosts homolog

Validar:

```bash
curl -f https://hml-cliniccortex.com.br/
curl -f https://hml-app.cliniccortex.com.br/
curl -f https://wa-hml.cliniccortex.com.br/health
curl -I https://wa-hml.cliniccortex.com.br/health
```

Conferir:

- APIs com `Cache-Control: no-store`;
- `X-Request-Id` presente;
- logs em `/opt/cliniccortex/logs/nginx/homolog`.

## 9. Certificado real de homologacao

Depois de DNS, porta 80, staging e homolog estarem saudaveis, rodar `Deploy Edge Homolog`:

- `init_certificates=true`;
- `certbot_staging=false`.

Validar:

```bash
docker compose -f /opt/cliniccortex/edge/docker-compose.edge.yml run --rm certbot renew --dry-run
docker exec cliniccortex-nginx-edge nginx -t
docker exec cliniccortex-nginx-edge nginx -s reload
```

## 10. Smoke funcional homolog

- Login no app.
- Tela de equipe.
- Status WhatsApp.
- Handshake Meta webhook.
- Webhook invalido retorna erro correto.
- Webhook valido enfileira/processa quando aplicavel.
- `/health/queues` sem backlog inesperado.
- Logs Nginx por dominio existem.

## 11. Gates antes de producao

- CORS por ambiente resolvido ou risco aceito explicitamente.
- Asaas/Google Calendar sinalizados como parciais.
- Rollback documentado:
  - versao anterior;
  - backup dos envs;
  - comando para reverter edge/app.
- Run ID e SHA exatos do artifact aprovado em homologacao registrados.
- Janela de manutencao definida se proxy legado ainda responder em producao.

## 12. Producao

- Merge controlado de `homolog` para `main`.
- CI passa em `main`.
- Rodar `Deploy Edge Production` com `init_certificates=true` e `certbot_staging=true`.
- Validar `http://wa.cliniccortex.com.br/.well-known/acme-challenge/<arquivo>` e `http://wa.cliniccortex.com.br/health/proxy`.
- Rodar `Deploy Edge Production` com `init_certificates=true` e `certbot_staging=false`.
- Rodar `Deploy Production` manualmente e informar:
  - `homolog_run_id`: run ID que publicou o artifact aprovado;
  - `release_sha`: SHA completo de 40 caracteres do mesmo artifact.
- Aprovar o GitHub Environment `production`.
- O workflow baixa o artifact pelo run ID, valida `SHA256SUMS`, manifesto, SHA, branch de origem e nomes das imagens. Qualquer divergencia interrompe a promocao.
- Producao nao faz checkout para build, nao executa `docker build` e sobe o compose com `--no-build`.
- Workflow de producao gera `/opt/cliniccortex/env/production.env` a partir dos GitHub Environment secrets, faz backup do env anterior, valida health interno, reload do `nginx-edge`, hosts publicos por Host header, redirect `www` e 404 temporario do `adm`.
- Validar:
  - `https://cliniccortex.com.br/`;
  - `https://www.cliniccortex.com.br/` redireciona para apex;
  - `https://app.cliniccortex.com.br/`;
  - `https://wa.cliniccortex.com.br/health`;
  - `https://adm.cliniccortex.com.br/` retorna 404 temporario.

## 13. Rollback de release

Usar o run ID e o SHA de um release anterior que tenha passado pelo mesmo fluxo de homologacao. Executar novamente `Deploy Production` com esses dois valores; o workflow valida e carrega exatamente as imagens arquivadas, sem recompilar. O env atual e preservado em `/opt/cliniccortex/env/backups/` antes da troca.

Nao retaggear imagens manualmente e nao montar um artifact novo para um SHA antigo. Se o artifact expirou, o release nao e mais elegivel para promocao automatica; gere e homologue um novo release.
