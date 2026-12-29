# RFC-0003 — Runtime, sandbox e confiabilidade

**Status:** Rascunho para discussão  
**Organização:** Napse  
**Idioma operacional:** Português brasileiro  
**Escopo:** Execução de agentes, isolamento, resiliência e auditabilidade  
**Framework técnico:** NAF-SDK  
**Framework operacional:** NOF  

---

## 1. Objetivo

Definir as regras mínimas para execução confiável de agentes e workflows, incluindo o uso criterioso de LangGraph, isolamento por ambiente, rastreabilidade, recuperação de falhas e substituição de ferramentas.

O runtime deverá permanecer pequeno, observável, governado e parcialmente operacional mesmo quando modelos ou fornecedores externos falharem.

---

## 2. Orquestração

LangGraph será utilizado quando o fluxo exigir:

- estado persistente;
- múltiplas etapas;
- interrupção;
- retomada;
- branching;
- coordenação entre agentes;
- human-in-the-loop;
- compensação;
- replay.

Chamadas simples não deverão ser artificialmente transformadas em grafos.

Jobs determinísticos e funções comuns deverão permanecer como jobs determinísticos e funções comuns.

---

## 3. Execução

Toda execução deverá possuir:

- `run_id`;
- `mission_id`;
- `task_id`;
- `agent_id`;
- versão do agente;
- versão do contrato;
- contexto utilizado;
- ferramentas chamadas;
- custo;
- latência;
- saída;
- avaliações;
- aprovações;
- erros;
- efeitos externos.

A execução deverá ser correlacionável do início ao fim.

---

## 4. Segurança operacional

Os ambientes mínimos são:

1. desenvolvimento;
2. sandbox;
3. shadow;
4. produção limitada;
5. produção.

Produção não poderá compartilhar credenciais irrestritas com desenvolvimento ou sandbox.

Cada ambiente deverá possuir:

- permissões próprias;
- credenciais próprias;
- políticas próprias;
- limites de recurso;
- logs;
- trilha de auditoria;
- mecanismo de interrupção.

---

## 5. Resiliência

O runtime deverá contemplar:

- retries limitados;
- circuit breaker;
- timeout;
- filas;
- dead-letter;
- outbox;
- idempotência;
- checkpoints;
- rollback ou ação compensatória;
- kill switch;
- modo degradado;
- restore testado.

Retries não poderão ser infinitos. Efeitos externos deverão ser idempotentes ou possuir compensação explícita.

---

## 6. Sandbox

Agentes em sandbox deverão operar com:

- filesystem restrito;
- diretórios permitidos explicitamente;
- acesso mínimo à rede;
- ferramentas autorizadas por allowlist;
- credenciais de teste;
- limites de CPU, memória e tempo;
- logs completos;
- ausência de acesso irrestrito à produção.

O sandbox deverá assumir que entradas, ferramentas e conteúdos externos podem ser maliciosos ou incorretos.

---

## 7. Shadow mode e canário

Antes da produção completa, agentes deverão passar por estágios controlados.

### Shadow mode

O agente:

- observa entradas reais;
- gera saídas;
- não produz efeitos externos;
- é comparado com a operação humana ou baseline;
- registra divergências.

### Canário

O agente:

- atua sobre escopo reduzido;
- possui orçamento limitado;
- possui kill switch;
- possui métricas de erro;
- possui rollback;
- pode ser desativado sem interromper o sistema inteiro.

---

## 8. Substituição de ferramentas

Ferramentas externas devem ser acessadas por interfaces estáveis quando a substituição for economicamente ou operacionalmente relevante.

A abstração deverá preservar o contrato de negócio, não fingir que fornecedores diferentes têm capacidades idênticas.

Adapters deverão explicitar:

- capacidades;
- limitações;
- formatos;
- erros;
- política de retry;
- idempotência;
- custos;
- requisitos de autenticação;
- efeitos externos.

---

## 9. Modo degradado

Quando um modelo, índice ou fornecedor falhar, o sistema deverá declarar seu modo de operação.

Possibilidades permitidas:

- interromper com erro explícito;
- continuar somente com regras determinísticas;
- executar apenas leitura;
- produzir rascunho sem ação externa;
- encaminhar para aprovação humana;
- usar fallback previamente autorizado.

O runtime não deverá mascarar falhas como sucesso.

---

## 10. Critério de aceite

O runtime somente poderá ser considerado funcional quando:

- toda execução relevante possuir identificadores correlacionáveis;
- workflows puderem ser retomados após interrupção;
- efeitos externos forem idempotentes ou compensáveis;
- produção estiver isolada de desenvolvimento e sandbox;
- existir kill switch;
- existir modo degradado explícito;
- retries e timeouts forem limitados;
- falhas puderem ser auditadas;
- ferramentas forem acessadas por contratos estáveis quando necessário;
- restore e rollback tiverem sido testados.
