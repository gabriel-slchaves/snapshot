# Decisão 0004 — Catálogo único de agentes

Data: 2026-07-23  
Status: aceita

## Contexto

O Agente de Inventário v0 existe no core e pode ser executado por script, mas a
CLI, a API e a plataforma web ainda exibem catálogos de demonstração distintos.
Essa divergência impede que a interface represente o runtime real.

## Decisão

- `naf-sdk/packages/core` será a implementação canônica do catálogo.
- Definições plugáveis serão descobertas em `naf-sdk/agents/*/agent.json`.
- CLI e API consultarão diretamente o catálogo do core.
- A web consultará a API e não manterá lista própria de agentes.
- O Agente de Inventário será o primeiro plugin real.
- Adaptadores de modelos locais usarão um contrato OpenAI-compatible e aceitarão
  apenas endpoints loopback por padrão.
- O usuário escolherá provedor e modelo por execução. LM Studio é apenas o
  provedor padrão atual; Ollama é uma alternativa suportada pelo mesmo contrato.
- Não haverá fallback automático para provedor remoto.
- Listar um agente não autoriza executá-lo.
- A web permanecerá somente leitura neste corte.

## Consequências

Agentes passam a ter concordância por identificador e contrato entre
superfícies. A disponibilidade será calculada separadamente para cada provedor
local, sem transformar uma escolha operacional em acoplamento arquitetural.
Plugins locais poderão ser adicionados sem alterar CLI, API ou web, desde que
respeitem o manifesto e o contrato de execução.
