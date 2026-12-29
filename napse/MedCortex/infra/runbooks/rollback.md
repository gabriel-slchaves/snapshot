# Rollback

Rollback de aplicacao na VPS:

1. Identificar um run anterior de `Deploy Homolog` que tenha passado pelo smoke e cujo artifact ainda esteja disponivel.
2. Registrar o `homolog_run_id` e o `release_sha` completo desse release.
3. Executar manualmente `Deploy Production` com os dois valores.
4. Aprovar o GitHub Environment `production`.
5. Confirmar que checksums e manifesto foram validados e que o compose subiu com `--no-build`.
6. Validar frontend, `/health`, equipe, WhatsApp e webhooks.
7. Registrar o incidente e o release revertido.

Nao fazer checkout ou build manual na VPS. Se o artifact anterior expirou, gerar e homologar um novo release corretivo.
