# Decisão 0001 — Fonte da verdade local da Napse

## Contexto

A Napse ainda depende de ferramentas externas e documentos dispersos para organizar tarefas, conhecimento e decisões.

## Decisão

Durante a fase inicial, a fonte da verdade operacional será criada dentro do próprio repositório, usando `NAPSE_MANIFEST.md`, `napse.registry.json` e a pasta `.napse/`.

## Motivo

Antes de substituir Notion, Jira, Obsidian ou Google Calendar, a Napse precisa provar que consegue registrar projetos, ativos, decisões, tarefas e execuções em um formato próprio, auditável e versionável.

## Consequências

- Notion/Jira continuam úteis, mas deixam de ser o centro da operação.
- A web UI não será construída antes de surgirem padrões reais de uso.
- O MCP Gateway não será prioridade antes dos agentes headless e do Napse Core v0.
- Os agentes devem gerar outputs compatíveis com os contratos internos.

## Status

Aceita.
