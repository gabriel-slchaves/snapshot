# Decisão 0003 — Fonte canônica do Agente de Inventário

## Contexto

O Dia 2 identificou duas cópias divergentes relacionadas ao NAF-SDK: `naf-sdk/` e `Napse Agents/naf-sdk-web/`. A segunda contém uma referência de worktree quebrada e não pode servir como base segura para nova implementação.

O primeiro agente operacional da Napse precisa nascer com escopo pequeno, execução headless, comportamento determinístico e rastreabilidade local.

## Decisão

- `naf-sdk/` é a fonte técnica canônica para a implementação do Agente de Inventário v0.
- `.napse/` na raiz é a fonte operacional local para decisões, execuções, eventos, outputs e auditorias.
- `Napse Agents/naf-sdk-web/` fica congelado e não deve receber alterações no Dia 3.
- O agente será implementado primeiro como núcleo determinístico em Python, sem LLM.
- LangGraph é opcional e só poderá envolver etapas determinísticas já estabilizadas.
- O wrapper LangGraph fica adiado no Dia 3.

## Motivo

Priorizar o núcleo determinístico reduz risco, evita overengineering, permite testes sem integrações externas e estabiliza primeiro o contrato operacional do agente.

## Consequências

- O agente será executável por script próprio, sem ampliar a CLI `naf` neste dia.
- Toda escrita da execução ficará restrita a `.napse/`.
- O worktree divergente permanecerá preservado para decisão humana futura.
- A estratégia de versionamento Git da fonte canônica continua pendente; nenhum repositório será inicializado automaticamente.
- Um wrapper LangGraph poderá ser criado depois, sem alterar as regras determinísticas do núcleo.

## Status

Aceita.
