# Decisão 0002 — Idioma operacional em português-br

## Contexto

A Napse está sendo construída como uma operação AI-first própria, com contratos, agentes, tarefas, decisões, eventos e artifacts internos. Para reduzir ambiguidade e manter coerência operacional, o idioma de trabalho precisa ser padronizado.

## Decisão

A partir do Dia 2, todo artifact interno novo ou normalizado da Napse deve usar português-br como idioma operacional padrão.

## Escopo

A regra vale para:

- documentação;
- schemas internos;
- contratos internos;
- nomes de arquivos criados pela operação;
- prompts de agentes;
- tasks;
- decisões;
- relatórios;
- eventos;
- outputs estruturados;
- nomes de funções/classes/variáveis de domínio interno.

## Exceções técnicas

Termos podem permanecer em inglês quando forem exigidos por:

- linguagens de programação;
- frameworks;
- bibliotecas;
- APIs externas;
- protocolos;
- convenções de mercado;
- arquivos técnicos padronizados;
- comandos de ferramentas externas.

Toda exceção deve ser justificada em relatório ou comentário operacional.

## Consequências

- Os contratos mínimos devem usar nomes em português-br.
- O `napse.registry.json` deve ser normalizado para português-br enquanto ainda não há consumidores automatizados.
- Prompts de agentes devem gerar outputs em português-br.
- A auditoria deve apontar termos em inglês não justificados.
- Integrações externas podem manter nomes técnicos originais quando necessário.

## Status

Aceita.
