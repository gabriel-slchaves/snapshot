# Atlassian Cutover

Runbook para trocar o sistema de registro externo para Confluence/Jira usando o
servidor MCP Atlassian configurado em `.mcp.json`.

## Pré-requisitos

- Atlassian Cloud com Confluence e Jira habilitados.
- Admin consent/OAuth concluído para `https://mcp.atlassian.com/v1/mcp/authv2`.
- Credenciais de exportação e importação carregadas por variáveis de ambiente
  locais ou secret manager. Nunca commitar tokens, cookies, API keys ou dumps
  com conteúdo sensível.
- Diretório `.temp/` disponível para manifests locais; ele já é ignorado pelo
  Git.

## Execução

1. Validar configuração MCP:

```powershell
uv run python tools/migrations/atlassian_migration.py mcp-check `
  --config .mcp.json `
  --out .temp/atlassian-mcp-check.json
```

2. Exportar inventário read-only das fontes antigas:

```powershell
uv run python tools/migrations/atlassian_migration.py inventory `
  --source all `
  --out .temp/atlassian-source-inventory.json
```

3. Gerar plano de importação:

```powershell
uv run python tools/migrations/atlassian_migration.py plan `
  --inventory .temp/atlassian-source-inventory.json `
  --out .temp/atlassian-import-plan.json
```

4. Executar importação autenticada em staging, revisar relatório, congelar
   escrita nas fontes antigas e repetir em produção.

5. Exportar inventário do destino em produção e comparar:

```powershell
uv run python tools/migrations/atlassian_migration.py compare `
  --source .temp/atlassian-source-inventory.json `
  --destination .temp/atlassian-destination-inventory.json `
  --out .temp/atlassian-compare.json
```

6. Validar textos de cutover:

```powershell
uv run python tools/migrations/atlassian_migration.py rewrite-check `
  --path docs `
  --path .napse `
  --path AGENTS.md `
  --path CLAUDE.md `
  --path README.md `
  --out .temp/atlassian-rewrite-check.json
```

## Aceite

- `.temp/atlassian-compare.json` com `missing=[]`, `hash_mismatches=[]` e
  `failed=false`.
- `.temp/atlassian-rewrite-check.json` com `matches=[]`.
- Codex e Claude autenticam no MCP `atlassian` e conseguem ler/criar/atualizar
  uma página Confluence de teste e uma issue Jira de teste.
- Gates locais verdes: `ruff format --check`, `ruff check`, `pyright` e
  `pytest`.

## Segurança

- `.mcp.json` deve conter somente endpoint, documentação e modo de auth.
- Logs não podem conter `Authorization`, cookies, refresh tokens, API tokens ou
  valores de variáveis de ambiente sensíveis.
- Qualquer arquivo gerado em `.temp/` deve ser tratado como potencialmente
  sensível e apagado após validação operacional.
