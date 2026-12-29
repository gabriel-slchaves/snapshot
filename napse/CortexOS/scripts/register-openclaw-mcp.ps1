$ErrorActionPreference = "Stop"

$payload = '{\"url\":\"http://langgraph-api:8000/mcp\",\"transport\":\"streamable-http\",\"connectionTimeoutMs\":10000}'

docker compose run --rm openclaw-cli mcp set cortexos-langgraph $payload
docker compose run --rm openclaw-cli mcp show cortexos-langgraph --json
