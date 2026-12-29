#!/usr/bin/env bash
set -euo pipefail

echo "== cortexOS Harness Init =="

if command -v node >/dev/null 2>&1; then
  echo "Node: $(node --version)"
else
  echo "Node nao encontrado"
  exit 1
fi

if command -v npm >/dev/null 2>&1; then
  echo "npm: $(npm --version)"
else
  echo "npm nao encontrado"
  exit 1
fi

if [ -d "langgraph-api/node_modules" ]; then
  (cd langgraph-api && npm run build && npm test)
else
  echo "Dependencias ausentes em langgraph-api/node_modules; rode: cd langgraph-api && npm install"
fi

if command -v docker >/dev/null 2>&1; then
  docker compose config >/dev/null
  echo "Docker Compose config: ok"
else
  echo "Docker nao encontrado; pulei validacao Compose"
fi

echo "OBSERVACOES OPERACIONAIS:"
echo " - Stack Docker/OpenClaw depende do Docker Desktop ativo"
echo " - MCP cortexos-langgraph foi validado via openclaw-cli quando a stack estava rodando"
echo " - Chamadas reais ao modelo dependem de OPENROUTER_API_KEY"
