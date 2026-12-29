# Docker OpenClaw + LangGraph + OpenRouter

Este documento descreve a stack criada para o cortexOS.

## Objetivo

Rodar OpenClaw e um servico LangGraph em containers separados, usando OpenRouter como gateway hospedado para modelos free/open-weight. O OpenClaw deve chamar o LangGraph por MCP Streamable HTTP.

## Servicos

| Servico | Porta local | Papel |
| --- | ---: | --- |
| `langgraph-api` | `127.0.0.1:8123` | API TypeScript com LangGraph OSS, Express e MCP |
| `openclaw-gateway` | `127.0.0.1:18789` | Gateway OpenClaw |
| `openclaw-cli` | sem porta | Sidecar para comandos CLI do OpenClaw |

## Contratos do LangGraph

### Health check

```http
GET /ok
```

Retorna dados basicos do servico e do modelo configurado.

### Invocacao HTTP

```http
POST /invoke
Content-Type: application/json

{ "input": "Criar um vault de ideias para o cortexOS" }
```

Resposta:

```json
{
  "category": "project",
  "summary": "...",
  "next_steps": ["..."],
  "connections": ["Inbox", "Vault", "Work"],
  "vault_target": "Work/Projetos ativos",
  "model_status": "openrouter"
}
```

Se `OPENROUTER_API_KEY` nao estiver configurada ou a API estiver indisponivel, o endpoint responde com `model_status: "fallback"` para manter smoke tests uteis.

### MCP

```text
http://langgraph-api:8000/mcp
```

Ferramenta exposta:

- `organize_idea(input: string)`: classifica e estrutura uma entrada do cortexOS.

## Fluxo de primeira execucao

```powershell
Copy-Item .env.example .env
# Opcional: preencha OPENROUTER_API_KEY para chamadas reais ao modelo.
# Troque OPENCLAW_GATEWAY_TOKEN antes de expor fora do localhost.
docker compose config
docker compose up -d --build
```

Depois registre o MCP no OpenClaw:

```powershell
.\scripts\register-openclaw-mcp.ps1
```

## Validacao

```powershell
.\.harness\init.ps1
curl.exe http://localhost:8123/ok
curl.exe -X POST http://localhost:8123/invoke `
  -H "Content-Type: application/json" `
  -d "{\"input\":\"Criar um projeto para organizar ideias do cortexOS\"}"
curl.exe http://localhost:18789/healthz
docker compose run --rm openclaw-cli mcp show cortexos-langgraph --json
```

## LangGraph Platform

`docker-compose.langgraph-platform.yml` prepara Redis, Postgres e Agent Server, mas fica desativado por padrao. Use apenas quando houver imagem de Agent Server e credenciais/licenca configuradas:

```powershell
docker compose -f docker-compose.yml -f docker-compose.langgraph-platform.yml --profile langgraph-platform config
```

## Decisoes de seguranca

- OpenClaw nao recebe montagem de `docker.sock`.
- As portas publicadas ficam limitadas a `127.0.0.1`.
- OpenClaw roda com `OPENCLAW_GATEWAY_TOKEN` local porque a imagem recusa gateway publicado sem autenticacao.
- `.env` fica ignorado por Git.
- A API key fica em `.env`; sem ela, o LangGraph usa fallback deterministico.
- O Agent Server oficial nao sobe automaticamente.

## Modelo padrao

O default atual e `openai/gpt-oss-20b:free`, verificado na API publica de modelos do OpenRouter em 2026-05-27. Troque `OPENROUTER_MODEL` no `.env` se preferir outro modelo listado em `https://openrouter.ai/api/v1/models`.
