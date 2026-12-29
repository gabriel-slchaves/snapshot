$ErrorActionPreference = "Stop"
Set-Location -LiteralPath (Join-Path $env:USERPROFILE "Desktop\herness\chavess")
pnpm chavess mcp serve
