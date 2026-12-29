#!/usr/bin/env bash
set -euo pipefail

docker compose run --rm openclaw-cli mcp set cortexos-langgraph '{"url":"http://langgraph-api:8000/mcp","transport":"streamable-http","connectionTimeoutMs":10000}'
docker compose run --rm openclaw-cli mcp show cortexos-langgraph --json
