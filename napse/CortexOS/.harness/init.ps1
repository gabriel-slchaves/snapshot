$ErrorActionPreference = "Stop"

Write-Host "== cortexOS Harness Init =="

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node nao encontrado"
}
Write-Host "Node: $(node --version)"

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "npm nao encontrado"
}
Write-Host "npm: $(npm --version)"

if (Test-Path "langgraph-api/node_modules") {
  Push-Location "langgraph-api"
  try {
    npm run build
    npm test
  } finally {
    Pop-Location
  }
} else {
  Write-Host "Dependencias ausentes em langgraph-api/node_modules; rode: cd langgraph-api && npm install"
}

if (Get-Command docker -ErrorAction SilentlyContinue) {
  docker compose config | Out-Null
  Write-Host "Docker Compose config: ok"
} else {
  Write-Host "Docker nao encontrado; pulei validacao Compose"
}

Write-Host "OBSERVACOES OPERACIONAIS:"
Write-Host " - Stack Docker/OpenClaw depende do Docker Desktop ativo"
Write-Host " - MCP cortexos-langgraph foi validado via openclaw-cli quando a stack estava rodando"
Write-Host " - Chamadas reais ao modelo dependem de OPENROUTER_API_KEY"
