# cortexOS Docker Stack

This workspace runs OpenClaw and a TypeScript LangGraph OSS service as separate
Docker Compose services. The model provider is OpenRouter, configured to use a
free/open-weight model by default.

## Services

- `langgraph-api`: TypeScript/Express + LangGraph OSS on `http://localhost:8123`
- `openclaw-gateway`: OpenClaw gateway on `http://127.0.0.1:18789`
- `openclaw-cli`: sidecar for OpenClaw CLI commands

## First Run

```powershell
Copy-Item .env.example .env
# Optional: set OPENROUTER_API_KEY for real model calls.
# Change OPENCLAW_GATEWAY_TOKEN before exposing beyond localhost.
docker compose config
docker compose up -d --build
```

If Docker Desktop is closed, start it before running the Compose commands.

## Health Checks

```powershell
curl.exe http://localhost:8123/ok
curl.exe -X POST http://localhost:8123/invoke `
  -H "Content-Type: application/json" `
  -d "{\"input\":\"Criar um vault de ideias para o cortexOS\"}"
curl.exe http://localhost:18789/healthz
```

`/invoke` keeps a deterministic fallback so it can respond even when
`OPENROUTER_API_KEY` is not configured. The Compose ports are published only on
`127.0.0.1`.

## OpenClaw MCP Registration

After the stack is running, register the LangGraph MCP server:

```powershell
.\scripts\register-openclaw-mcp.ps1
```

The MCP endpoint exposed inside the Compose network is:

```text
http://langgraph-api:8000/mcp
```

The tool name exposed by MCP is `organize_idea`.

OpenClaw requires gateway authentication when published from a container. The
default `.env.example` uses a local development token:
`cortexos-local-dev-token`.

## TypeScript Development

```powershell
Set-Location langgraph-api
npm install
npm run build
npm test
npm run dev
```

## Optional LangGraph Platform Prep

The file `docker-compose.langgraph-platform.yml` is intentionally separate and
profile-gated. It adds Redis, Postgres, and a placeholder Agent Server service
for a future LangGraph Platform build.

Example config check:

```powershell
docker compose -f docker-compose.yml -f docker-compose.langgraph-platform.yml --profile langgraph-platform config
```

Do not use the platform profile until `LANGGRAPH_AGENT_SERVER_IMAGE`,
`LANGGRAPH_CLOUD_LICENSE_KEY`, and `LANGSMITH_API_KEY` are configured.
