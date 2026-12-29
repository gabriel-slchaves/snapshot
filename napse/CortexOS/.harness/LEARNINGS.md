# Learnings - cortexOS

## Decisoes registradas

- O runtime principal de LangGraph deve ser TypeScript/Node, nao Python.
- O provedor padrao de modelo e OpenRouter.
- O modelo padrao e `openai/gpt-oss-20b:free`, verificado no endpoint publico de modelos do OpenRouter em 2026-05-27.
- O LangGraph Agent Server oficial fica preparado em Compose separado, mas nao roda por padrao.
- OpenClaw chama LangGraph via MCP Streamable HTTP em `http://langgraph-api:8000/mcp`.

## Padroes uteis

- Todo endpoint de smoke test deve funcionar sem API key quando possivel.
- O grafo deve retornar partial updates, nao mutar estado e devolver o estado inteiro.
- O MCP deve criar transporte por requisicao em modo stateless para evitar vazamento entre clientes.
- Em Windows sem Bash/WSL, usar `.harness/init.ps1` para bootstrap do harness.
- O JSON do `openclaw mcp set` precisa de aspas escapadas no PowerShell para chegar valido ao container.
- OpenClaw Gateway em container exige token/senha quando publicado; `--allow-unconfigured` sozinho nao basta.

## Riscos conhecidos

- O endpoint `/healthz` do OpenClaw pode variar conforme a versao da imagem.
- O MCP SDK e LangChain/LangGraph evoluem rapido; manter versoes travadas por lockfile apos validacao.
- Pulls de imagens grandes devem ser evitados no runtime padrao; usar provider hospedado reduz o peso da primeira execucao.
