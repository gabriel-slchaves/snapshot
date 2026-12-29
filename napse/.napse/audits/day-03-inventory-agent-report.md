# Relatório Dia 3 — Inventory Agent v0

## 1. Objetivo do Dia 3

Entregar o primeiro agente operacional da Napse como núcleo determinístico, headless e auditável.

## 2. Decisões aplicadas

- `naf-sdk/` é a fonte técnica canônica.
- `.napse/` é a fonte operacional local e cache auditável.
- `Napse Agents/naf-sdk-web/` permanece congelado.
- O núcleo determinístico foi priorizado antes de wrappers.
- LangGraph permanece opcional como wrapper fino.

## 3. Arquivos criados ou alterados

### Dentro de `naf-sdk/`

- `packages/core/src/naf_sdk/agentes/__init__.py`
- `packages/core/src/naf_sdk/agentes/inventario.py`
- `scripts/executar_agente_inventario.py`
- `tests/unit/test_agente_inventario.py`

### Dentro da operação local

- `napse.registry.json`
- `.napse/decisions/0003-fonte-canonica-naf-sdk-inventory-agent.md`
- `.napse/schemas/execucao-agente.schema.json`
- `.napse/outputs/inventory-agent-v0.md`
- `.napse/outputs/inventory-agent-v0.json`
- `.napse/runs/inventory-agent-dia-03.json`
- `.napse/events/inventory-agent-dia-03.jsonl`
- `.napse/audits/day-03-inventory-agent-report.md`

## 4. Localização da implementação

O núcleo foi implementado no pacote central do NAF-SDK porque a Decisão 0003 definiu `naf-sdk/` como fonte técnica canônica. A superfície de execução ficou em `naf-sdk/scripts/` para evitar ampliar a CLI existente.

## 5. Arquitetura do agente

O agente usa Python determinístico, contrato `AgentSpec`, varredura por metadados, regras explícitas de segurança e validação estrutural local.

Wrapper LangGraph adiado. O Dia 3 priorizou o núcleo determinístico para reduzir risco, evitar overengineering e estabilizar primeiro o contrato operacional do agente.

## 6. Como executar

```powershell
& 'C:\Users\User\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' 'C:\Users\User\Desktop\napse\naf-sdk\scripts\executar_agente_inventario.py' '--raiz' '.' '--saida' '.napse\outputs' '--id-execucao' 'inventory-agent-dia-03' '--profundidade-maxima' '5' '--modo-somente-leitura'
```

## 7. O que o agente faz

Mapeia ativos, pastas, manifests, documentação, Git, worktrees, arquivos sensíveis por nome, dependências, artefatos, achados, recomendações, dúvidas e limitações.

## 8. O que o agente não faz

- não cria tarefas;
- não altera produtos;
- não lê segredos;
- não acessa rede;
- não executa scripts externos;
- não segue worktrees para fora da raiz;
- não usa LLM para tarefas determinísticas.

## 9. Outputs gerados

- Markdown de inventário;
- JSON estruturado;
- registro da execução;
- log de eventos JSONL;
- este relatório.

Rastreamento externo ainda não configurado. A rastreabilidade local foi feita por arquivos em `.napse/`.

## 10. Validação

- Validação estrutural mínima aprovada.
- Ajv 2020 validou 7 ativos, 8 achados, 8 recomendações, 1 execução e 758 eventos; nenhuma falha foi encontrada.
- Schemas usados: Ativo, Achado, Recomendação, ExecuçãoAgente e RegistroEvento.
- Limitação: formatos avançados do JSON Schema exigem validação externa pós-execução.

## 11. Testes

- 7 testes unitários passaram em 0,40 s.
- Nenhum teste pesado, Docker, build, migration ou integração externa foi executado.

## 12. Riscos encontrados pelo agente

- **alto** — Raiz operacional sem Git
- **alto** — Worktree quebrado em Napse Agents
- **alto** — Duplicação divergente do NAF-SDK
- **alto** — Arquivos potencialmente sensíveis não auditados
- **medio** — Dependências e artefatos compilados dentro dos ativos
- **medio** — Colisão semântica entre CortexOS físico e conceitual
- **alto** — ClinicCortex possui alterações locais relevantes
- **alto** — MedCortex sem metadados Git locais

## 13. Sugestões de tarefas não criadas

- Definir estratégia de versionamento da operação — depende de aprovação, prioridade e responsável humanos.
- Preservar e decidir o destino do worktree — depende de aprovação, prioridade e responsável humanos.
- Consolidar a fonte técnica canônica — depende de aprovação, prioridade e responsável humanos.
- Executar auditoria segura de segredos — depende de aprovação, prioridade e responsável humanos.
- Definir política de artefatos reproduzíveis — depende de aprovação, prioridade e responsável humanos.
- Manter distinção explícita do CortexOS — depende de aprovação, prioridade e responsável humanos.
- Atribuir responsável ao estado do ClinicCortex — depende de aprovação, prioridade e responsável humanos.
- Restabelecer proveniência versionada do MedCortex — depende de aprovação, prioridade e responsável humanos.

## 14. Próximos passos recomendados

O Dia 4 pode começar com revisão humana dos achados e desenho do Planner Agent. Antes de ampliar código, deve-se decidir o versionamento Git da fonte canônica.

## 15. Conclusão

- O Inventory Agent v0 está funcional? Sim.
- Ele respeita modo somente leitura? Sim; toda escrita operacional ficou em `.napse/`.
- Ele grava outputs corretamente? Sim.
- Ele pode servir de base ao Planner Agent? Sim, após revisão humana dos contratos e achados.
- LangGraph foi usado? Não; foi adiado.
- Decisões humanas pendentes: versionamento Git, destino do worktree congelado e responsável pelo ClinicCortex.
