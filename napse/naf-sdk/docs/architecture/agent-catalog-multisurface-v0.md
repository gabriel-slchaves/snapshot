# Catálogo único de agentes — plano de concordância v0

## Estado atual

O Agente de Inventário v0 é uma implementação real e determinística em
`packages/core`, mas só é executável pelo script `scripts/executar_agente_inventario.py`.
A CLI lista fixtures de demonstração, a API publica fixtures em `/v1/demo/agents`
e a página web de agentes usa um catálogo mockado próprio. Portanto, as três
superfícies não concordam sobre quais agentes existem.

O inventário operacional de 2026-07-06 registrou sete ativos, oito achados,
oito recomendações, três duplicações suspeitas e nove dúvidas. A inspeção de
metadados de 2026-07-23 confirmou que `naf-sdk/` contém fisicamente core, CLI,
API, web, worker, MCP, testes e infraestrutura, sem Git próprio nesta cópia.

## Invariante

Um agente registrado no NAF deve aparecer com o mesmo identificador, contrato e
estado na CLI, na API e na plataforma web. Nenhuma superfície mantém catálogo
paralelo.

## Fonte única

O catálogo canônico vive no core e descobre manifestos locais em
`agents/*/agent.json`. Cada manifesto declara:

- contrato `AgentSpec`;
- entrypoint Python;
- modo de execução;
- superfícies autorizadas;
- capacidades;
- requisitos locais;
- provedores e modelos locais selecionáveis;
- configuração pública sem credenciais.

A descoberta apenas lê e valida manifestos. Código do plugin só é importado
quando uma execução é explicitamente solicitada pela CLI.

## Corte de implementação

1. Criar contratos e catálogo local no core.
2. Registrar o Agente de Inventário como primeiro plugin real.
3. Disponibilizar adaptador para modelos locais por endpoint loopback.
4. Fazer `naf agents list/show/run` consultar o catálogo real.
5. Expor o mesmo catálogo em `GET /v1/agents`.
6. Fazer a página `/agents` consumir a API, removendo sua dependência de mocks.
7. Criar testes de concordância entre core, CLI e API e validar o build web.

## Gates

- nenhum manifesto pode apontar para fora das raízes de plugins autorizadas;
- listagem não importa nem executa código;
- execução exige ação explícita;
- endpoints de modelos locais aceitam somente loopback;
- cada provedor tem disponibilidade e bloqueios próprios;
- LM Studio é a configuração padrão atual, não uma dependência arquitetural;
- LM Studio e Ollama usam o mesmo contrato OpenAI-compatible em loopback;
- provedor e modelo podem ser escolhidos por execução;
- ausência de todos os provedores locais é exibida como bloqueio, nunca como
  sucesso;
- não há fallback automático para API remota;
- nenhum agente é ativado automaticamente;
- a web é somente leitura neste corte;
- alterações de produto fora de `naf-sdk/` são proibidas.

## Direção dos documentos de referência

Dos documentos anexos, este corte adota: scaffolding antes de autonomia,
interfaces como janelas sobre a mesma inteligência, skills/plugins
componíveis, guardrails em código, ledger/eventos e execução local-first.

Não adota ainda: autonomia contínua, meta-agentes que escrevem o framework,
GraphRAG obrigatório, voz, personalidade ou LangGraph como requisito para
agentes determinísticos.
