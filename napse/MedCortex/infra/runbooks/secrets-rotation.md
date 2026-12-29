# Rotacao de secrets

Os secrets reais devem ficar fora do Git em:

- `/opt/cliniccortex/env/homolog.env`
- `/opt/cliniccortex/env/production.env`

Permissoes esperadas:

```bash
chown deploy:deploy /opt/cliniccortex/env/*.env
chmod 600 /opt/cliniccortex/env/*.env
```

Rotacionar por ambiente, nesta ordem:

1. Criar o novo secret no provedor externo.
2. Atualizar o GitHub Environment do ambiente.
3. Executar novamente o deploy do mesmo release aprovado. Em producao, usar o `homolog_run_id` e o `release_sha` originais.
4. Confirmar que os containers foram recriados com as imagens existentes e `--no-build`.
5. Validar `/health` e o smoke das integracoes afetadas.
6. Revogar o secret antigo no provedor.

A rotacao de configuracao nao autoriza recompilar ou retaggear um release.
