# `napse-core`

Camada de **processo build-time** da Napse: operacionaliza o NOF (metodologia) com Core Skills, harness, missões, gates e state-sync. Roda **sobre** o NAF e é exposta só pela superfície MCP `interna`.

> Reescrito em 2026-06-09. Terminologia: **Core Skills** (build-time, ex-"Napse Core skills") ≠ **Kernel Services** (runtime, ex-"SDK skills"). Glossário canônico na Especificação Técnica (Confluence).

## Estado real

Este pacote contém **apenas** `roles.py` (Planner/Generator/Evaluator/Fixer) e este README. O catálogo de Core Skills é metodologia documentada no Confluence (página Napse Core), **não comandos implementados**. A funcionalidade equivalente que já existe vive no NAF: `memory/context_pack.py`, `memory/store.py`, `runtime/coding_agent/graph.py` (o **Coordinator**) e os artefatos `.napse/`.

Não bloquear missão procurando comando inexistente aqui.

## Ordem de materialização (decisão 2026-06-09)

1. **Eval runner** (M5 — NAPSE-30): lê manifesto YAML, executa casos contra o grafo, compara baseline, exit code real. Cap: 1 arquivo, sem framework. É a primeira peça porque o gate "eval obrigatório por agente" era decorativo até então.
2. Pós-60d, com o runner existindo e o knowledge-qa ativo: `missions/`, `tasks/` (lock single-writer), `state_sync/` (Confluence↔Jira↔código, bloqueia em conflito, evento de auditoria), `atlassian_service/` (credencial de serviço — NAPSE-33), skills build-time como comandos.
3. **Adapter Chavess** (upstream do Harness): encapsulado, nomes internos nunca vazam; `.napse/` é o único contrato portátil. Depois do eval runner.

## Papéis (`roles.py`)

Planner e Evaluator não escrevem arquivos; Generator e Fixer escrevem sob lock. Evaluator não corrige o próprio achado. Todos exigem eval, checkpoint e aprovação para ações sensíveis.

## Regras vigentes

Checkpoint de fim de sessão: **≤10 linhas + `next_agent`** em `.napse/progress.md`. Cada agente atualiza a própria task externa. Done = merge em `main` + push.
