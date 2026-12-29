# Relatório operacional — NAF multisuperfície e agentes locais

Data: 2026-07-23

## 1. Objetivo

Inventariar a raiz agregadora e eliminar a divergência entre os agentes
conhecidos pela CLI, pelo servidor e pela plataforma web. O corte também cria
uma fronteira plugável para modelos locais, sem fixar o NAF a um fornecedor.

## 2. Inventário executado

O Agente de Inventário foi executado pelo catálogo canônico, em modo somente
leitura, sobre a raiz atual:

```powershell
uv run --project naf-sdk --all-packages --frozen naf agents run `
  inventory_agent_v0 `
  --catalog-root naf-sdk `
  --workspace-root . `
  --execution-id inventory-agent-2026-07-23 `
  --max-depth 5 `
  --read-only
```

Resultado estruturado:

- 7 ativos;
- 11 pastas relevantes;
- 69 manifests técnicos;
- 288 documentos;
- 2 repositórios Git e 1 worktree;
- 25 caminhos sensíveis detectados apenas pelo nome;
- 11 diretórios de dependências instaladas;
- 8 artefatos compilados;
- 3 duplicações suspeitas;
- 7 achados, 7 recomendações, 9 dúvidas e 1 limitação.

Nenhum conteúdo de arquivo sensível foi lido ou reproduzido.

## 3. Problema de concordância

Antes deste corte, o Agente de Inventário era executável por um script isolado,
enquanto CLI, API e web mantinham projeções diferentes ou de demonstração. Um
agente criado em uma superfície não aparecia necessariamente nas demais.

## 4. Arquitetura implementada

```text
agents/*/agent.json
        ↓
catálogo e contratos no core
        ├── naf agents list/show/run
        ├── GET /v1/agents
        └── /agents na web → GET /v1/agents
```

O manifesto é a fonte única de identidade, entrypoint, modo de execução,
capacidades, superfícies e opções de provedor. A listagem valida metadados, mas
não importa nem executa o plugin.

Foram registrados:

- `inventory_agent_v0`: núcleo determinístico, pronto e visível em CLI, API e
  web;
- `local_assistant_v0`: adaptador local OpenAI-compatible, visível nas mesmas
  superfícies.

## 5. Escolha de provedor e modelo

LM Studio é o padrão operacional atual, não uma dependência arquitetural.
O manifesto do Assistente Local declara perfis para:

- `lm_studio`, em `127.0.0.1:1234`;
- `ollama`, em `127.0.0.1:11434`.

O usuário escolhe `--provider` e `--model` em cada execução. O catálogo calcula
disponibilidade e bloqueios por provedor. Um modelo alternativo pode ser usado
sem alterar o agente, a CLI, a API ou a web.

O adaptador:

- aceita somente HTTP(S) em loopback;
- não inicia servidores;
- não instala nem baixa modelos;
- não usa credenciais;
- não faz fallback automático para APIs remotas;
- exige escolha explícita de modelo quando o perfil não possui padrão.

No encerramento deste corte, o servidor do LM Studio estava indisponível e o
endpoint OpenAI-compatible do Ollama estava responsivo. Por isso, o Assistente
Local aparece pronto por meio do Ollama, enquanto o perfil LM Studio conserva
seu bloqueio próprio. Nenhuma inferência foi executada.

## 6. Como executar

Listar o catálogo:

```powershell
uv run --project naf-sdk --all-packages --frozen naf agents list --root naf-sdk
```

LM Studio:

```powershell
uv run --project naf-sdk --all-packages --frozen naf agents run `
  local_assistant_v0 `
  --catalog-root naf-sdk `
  --workspace-root . `
  --prompt "Resuma o contexto aprovado." `
  --provider lm_studio `
  --model google/gemma-4-e4b
```

Ollama:

```powershell
uv run --project naf-sdk --all-packages --frozen naf agents run `
  local_assistant_v0 `
  --catalog-root naf-sdk `
  --workspace-root . `
  --prompt "Resuma o contexto aprovado." `
  --provider ollama `
  --model <modelo-local>
```

Servidor:

```powershell
uv run --project naf-sdk --all-packages --frozen `
  uvicorn naf_api.app:create_app --factory `
  --app-dir naf-sdk/apps/api/src --port 8000
```

Web:

```powershell
pnpm --dir naf-sdk/apps/web dev
```

## 7. Validação

- contratos Pydantic validam manifestos e perfis de provedor;
- 40 testes Python focados passaram; houve um aviso de depreciação entre
  Starlette TestClient e httpx;
- testes confirmam descoberta sem importação de plugins;
- testes confirmam presença do inventário nas três superfícies;
- teste confirma troca para Ollama e modelo escolhido sem chamada real;
- teste confirma rejeição de endpoint remoto;
- CLI e API retornam os mesmos IDs;
- smoke integrado confirmou os mesmos dois IDs e os perfis `lm_studio` e
  `ollama` na API e em `/agents`;
- lint Python e ESLint foram executados;
- build Next.js foi executado sem buscar fontes externas.

Nenhuma inferência local foi forçada para validar o contrato. Uma execução real
depende de o usuário iniciar o provedor escolhido e disponibilizar o modelo.

## 8. Principais achados do inventário

Riscos altos:

- raiz operacional sem Git;
- worktree quebrado em `Napse Agents/naf-sdk-web`;
- cópia divergente do NAF-SDK;
- arquivos potencialmente sensíveis ainda não auditados;
- ClinicCortex com alterações locais relevantes.

Riscos médios:

- dependências e artefatos compilados dentro dos ativos;
- colisão semântica entre CortexOS físico e conceitual.

## 9. Direção aplicada

Dos documentos de referência foram adotados:

- uma inteligência operacional com várias superfícies, e não três catálogos;
- scaffolding e contratos antes de autonomia;
- plugins componíveis;
- local-first para tarefas não relacionadas a código;
- guardrails determinísticos e rastreabilidade local;
- gates humanos antes de execução ou mudança de estado.

Não foram adotados neste corte:

- autonomia contínua;
- meta-agentes que alteram o framework;
- GraphRAG ou LangGraph como obrigação;
- criação automática de tarefas;
- fallback remoto silencioso;
- configuração de UI para executar ações ainda sem contrato de supervisão.

## 10. Próximos passos

1. Revisar humanamente os sete achados.
2. Iniciar o provedor escolhido e executar um smoke local aprovado.
3. Criar eval manifest e baseline para o Assistente Local.
4. Definir a execução supervisionada via web sobre o mesmo contrato.
5. Resolver versionamento da fonte canônica e o destino do worktree divergente.
6. Desenhar o Planner Agent sem transformar recomendações em tarefas
   automaticamente.

## 11. Conclusão

O NAF possui catálogo único funcional em CLI, API e web. O Agente de Inventário
é executável pelo catálogo. Agentes locais são plugáveis por manifesto, e
provedor e modelo são escolhas por execução. LM Studio permanece como padrão
atual, mas pode ser trocado por Ollama sem alterar a arquitetura. O avanço para
execução web deve preservar autorização humana, evals e a mesma fonte canônica.
