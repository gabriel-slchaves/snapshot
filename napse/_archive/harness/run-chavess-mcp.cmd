@echo off
setlocal
cd /d "%USERPROFILE%\Desktop\herness\chavess" || exit /b 1
pnpm chavess mcp serve
