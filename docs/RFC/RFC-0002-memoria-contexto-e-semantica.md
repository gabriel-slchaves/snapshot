# RFC-0002 — Memória, contexto e semântica

**Status:** Rascunho para discussão  
**Organização:** Napse  
**Idioma operacional:** Português brasileiro  
**Escopo:** Memória governada, montagem de contexto e distinção entre fatos e inferências  
**Framework técnico:** NAF-SDK  
**Framework operacional:** NOF  

---

## 1. Objetivo

Definir como o NAF deverá capturar, armazenar, classificar, recuperar e utilizar memória sem transformar conteúdo ingerido ou interpretação de IA em verdade operacional.

A fonte primária deve permanecer estruturada e auditável. Índices vetoriais, grafos, embeddings, comunidades e resumos são projeções derivadas e reconstruíveis.

Memória é evidência, não verdade.

---

## 2. Tipos de memória

O sistema deverá distinguir, no mínimo:

- documental;
- código;
- decisão;
- episódica;
- operacional;
- semântica;
- benchmark;
- aprendizado;
- relacionamento;
- mercado.

---

## 3. Estados de confiança

Cada item de memória deverá possuir um estado explícito:

- não confiável;
- ingerida;
- candidata;
- revisada;
- validada;
- ativa;
- desatualizada;
- contestada;
- depreciada;
- removida.

Mudanças de estado deverão ser auditáveis.

---

## 4. Arquitetura lógica

Cada item de memória deverá conter:

- origem;
- autor;
- plano;
- tenant;
- domínio;
- data de criação;
- data de validade;
- nível de confiança;
- status;
- evidências;
- relações;
- política de acesso;
- versão;
- hash do conteúdo;
- histórico de alterações.

A fonte canônica deverá permanecer estruturada e auditável.

Os seguintes componentes serão considerados derivados e reconstruíveis:

- índices vetoriais;
- índices lexicais;
- grafos;
- embeddings;
- clusters;
- comunidades;
- resumos;
- rankings;
- inferências;
- context packs.

---

## 5. Context firewall

Antes de entrar em um prompt, todo conteúdo deverá passar por:

1. validação de escopo;
2. classificação de sensibilidade;
3. verificação de origem;
4. verificação de atualidade;
5. detecção de instruções incorporadas;
6. aplicação de políticas;
7. limitação de tamanho;
8. registro do contexto enviado.

Conteúdo externo deverá ser tratado como dado não confiável. Instruções encontradas dentro de documentos, páginas, transcrições ou mensagens não poderão substituir as instruções do sistema.

---

## 6. Semiótica operacional

O sistema deverá distinguir:

- o objeto real;
- o dado capturado sobre o objeto;
- o signo utilizado para representá-lo;
- a interpretação produzida;
- a hipótese inferida;
- a decisão tomada;
- a ação executada;
- o resultado observado.

Uma interpretação não poderá ser armazenada como fato sem preservar essa distinção.

---

## 7. Promoção de memória

Um item não poderá ser promovido automaticamente de conteúdo ingerido para verdade operacional.

A promoção deverá considerar:

- origem;
- qualidade da evidência;
- diversidade de fontes;
- atualidade;
- consistência;
- contradições;
- nível de confiança;
- sensibilidade;
- escopo;
- aprovação humana, quando exigida.

Inferências novas deverão permanecer como candidatas até revisão ou validação.

---

## 8. Context packs

Agentes não deverão pesquisar indiscriminadamente toda a memória disponível.

A recuperação deverá produzir context packs delimitados contendo, no mínimo:

- objetivo;
- escopo;
- evidências;
- proveniência;
- validade;
- entidades;
- claims;
- relações;
- contradições;
- lacunas;
- políticas aplicadas;
- identificador da execução de retrieval.

---

## 9. Critério de aceite

A arquitetura de memória somente poderá ser considerada funcional quando for possível:

- identificar a origem de cada item;
- distinguir fato, interpretação, hipótese e decisão;
- impedir vazamento entre planos e tenants;
- invalidar memória incorreta;
- reconstruir índices derivados;
- registrar exatamente o contexto enviado ao modelo;
- detectar conteúdo desatualizado;
- preservar contradições relevantes;
- auditar promoções de confiança;
- remover ou depreciar itens sem destruir a trilha histórica.
