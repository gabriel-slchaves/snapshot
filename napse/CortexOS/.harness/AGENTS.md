# AGENTS.md - cortexOS Docker Stack

Migrado para Harness Engineering em: 2026-05-27

Estado na migracao: scaffold inicial com Docker Compose, OpenClaw, LangGraph OSS em TypeScript e OpenRouter. O projeto ainda nao e um repositorio Git e nao possui CI/CD.

## Identidade do projeto

cortexOS e uma base containerizada para experimentar um assistente de criacao, organizacao e execucao de ideias. A stack atual nao implementa a UI completa descrita em `base.txt`; ela fornece a infraestrutura para OpenClaw chamar um servico LangGraph local que usa OpenRouter como provedor de modelos.

## Arquitetura atual

- `docker-compose.yml`: sobe `langgraph-api`, `openclaw-gateway` e o sidecar `openclaw-cli`.
- `langgraph-api`: servico TypeScript/Node 24 com Express, LangGraph OSS, OpenRouter e endpoint MCP Streamable HTTP.
- `docker-compose.langgraph-platform.yml`: preparacao opcional para LangGraph Agent Server oficial com Redis/Postgres, desativada por perfil.
- `scripts/register-openclaw-mcp.ps1` e `.sh`: registram o MCP server `cortexos-langgraph` no OpenClaw.

## Modulos e responsabilidades

- `langgraph-api/src/agent.ts`: construcao e exportacao do grafo LangGraph.
- `langgraph-api/src/nodes.ts`: classificacao heuristica, chamada OpenRouter e fallback deterministico.
- `langgraph-api/src/state.ts`: tipos e schema de estado do grafo.
- `langgraph-api/src/server.ts`: endpoints HTTP `/ok`, `/invoke` e MCP `/mcp`.
- `docs/docker-openclaw-langgraph.md`: documentacao operacional da stack.

## Debitos tecnicos conhecidos

- Docker Desktop precisa estar ativo para subir containers.
- OpenClaw exige `OPENCLAW_GATEWAY_TOKEN` quando o gateway e publicado a partir de container.
- OpenRouter requer `OPENROUTER_API_KEY`; sem ela o servico responde via fallback deterministico.
- A stack ainda nao tem CI/CD.
- O teste automatizado local cobre fallback do grafo; MCP e OpenClaw foram validados por smoke test manual.

## Fronteiras inviolaveis

- Nao montar `docker.sock` no OpenClaw.
- Nao exigir chaves cloud para o runtime padrao; use fallback se `OPENROUTER_API_KEY` estiver ausente.
- Manter portas publicadas em `127.0.0.1` salvo decisao explicita de expor na rede.
- Manter OpenRouter como provedor hospedado padrao, usando modelo free/open-weight configuravel.
- Manter LangGraph Platform em arquivo separado e profile-gated.
- Nao colocar regras de negocio do grafo dentro do Compose.

## Quality gates

Rodar a partir da raiz:

```bash
bash .harness/init.sh
```

No Windows sem Bash/WSL:

```powershell
.\.harness\init.ps1
```

Rodar diretamente no pacote TypeScript:

```bash
cd langgraph-api
npm run build
npm test
```

Validar Compose:

```bash
docker compose config
```

## O que NAO fazer

- Nao substituir o servico TypeScript por Python.
- Nao ativar `docker-compose.langgraph-platform.yml` sem imagem/licenca/chaves configuradas.
- Nao commitar `.env` com segredos.
- Nao remover fallback do grafo; ele e necessario para smoke tests sem API key ou provedor disponivel.

## Contexto de sessao - ler sempre

1. Leia `base.txt` para entender a direcao de produto.
2. Leia `docs/docker-openclaw-langgraph.md` para operar a stack.
3. Rode `bash .harness/init.sh` ou `.\.harness\init.ps1` antes de implementar mudancas.
4. Mantenha alteracoes pequenas e verificaveis.
