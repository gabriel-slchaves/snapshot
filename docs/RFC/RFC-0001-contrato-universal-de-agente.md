# RFC-0001 — Contrato universal de agente

**Status:** Rascunho para discussão  
**Organização:** Napse  
**Idioma operacional:** Português brasileiro  
**Escopo:** Contrato mínimo obrigatório para agentes do NAF/NAF-SDK  
**Framework técnico:** NAF-SDK  
**Framework operacional:** NOF  

---

## 1. Objetivo

Definir o contrato universal que todo agente deverá cumprir antes de entrar em operação.

O contrato existe para impedir que agentes sejam criados apenas como prompts desconectados, sem identidade, limites, schemas, responsabilidade humana, política de memória ou critérios de desativação.

Nenhum agente entra em produção diretamente a partir de um prompt.

---

## 2. Identidade

Todo agente deverá possuir:

- ID imutável;
- nome;
- versão;
- plano;
- domínio;
- owner humano;
- status;
- descrição da missão.

---

## 3. Operação

Todo agente deverá declarar:

- gatilhos aceitos;
- schema de entrada;
- schema de saída;
- eventos consumidos;
- eventos produzidos;
- ferramentas autorizadas;
- limites de tempo;
- política de retry;
- chave de idempotência;
- orçamento máximo;
- modelos permitidos.

---

## 4. Memória

Todo agente deverá declarar:

- escopos de leitura;
- escopos de escrita;
- tipos de memória permitidos;
- política de retenção;
- critérios de promoção;
- critérios de invalidação.

---

## 5. Governança

Todo agente deverá declarar:

- invariantes;
- ações proibidas;
- aprovações obrigatórias;
- critérios de escalonamento;
- avaliações;
- logs obrigatórios;
- estratégia de rollback;
- responsável pela desativação.

---

## 6. Ciclo de vida

O ciclo de vida mínimo de um agente será:

1. proposto;
2. especificado;
3. sandbox;
4. shadow mode;
5. canário;
6. produção limitada;
7. produção;
8. depreciado;
9. arquivado.

---

## 7. Invariante central

Nenhum agente poderá:

- entrar em produção diretamente a partir de um prompt;
- alterar o próprio contrato;
- ampliar as próprias permissões;
- mudar os próprios critérios de avaliação;
- acessar memória fora do escopo declarado;
- executar ferramentas não autorizadas;
- produzir efeitos externos sem respeitar as aprovações definidas.

---

## 8. Critério de aceite

Um agente somente poderá avançar para sandbox quando:

- possuir manifesto versionado;
- possuir schemas de entrada e saída;
- possuir owner humano;
- possuir escopos de memória definidos;
- possuir ferramentas explicitamente autorizadas;
- possuir política de erro, retry e idempotência;
- possuir logs mínimos;
- possuir critérios de avaliação;
- possuir estratégia de rollback ou compensação;
- possuir procedimento de desativação.
