# Audit log imutável

## Escopo

A migration `0006_immutable_audit_log.sql` cria a tabela `audit_log`, e a
migration `0007_separate_billing_audit_domain.sql` separa a taxonomia de
assinatura SaaS do financeiro operacional. A trilha cobre eventos de:

- autenticação;
- equipe;
- integrações;
- agenda;
- agente;
- financeiro operacional da clínica;
- billing da assinatura MedCortex.

Os controllers registram somente eventos concluídos. Tentativas de login
negadas usam motivo genérico. Payloads, senhas, tokens, assinaturas de webhook,
texto de mensagens, dados clínicos, documentos e cartões não entram no evento.

## Garantias no PostgreSQL

- somente `INSERT` é permitido;
- `UPDATE`, `DELETE` e `TRUNCATE` falham com SQLSTATE `55000`;
- cada clínica possui uma cadeia SHA-256 serializada por advisory lock;
- eventos sem clínica usam uma cadeia de sistema separada;
- `idempotency_key`, quando informado, é único;
- metadata é um objeto JSON redigido e limitado a 16 KiB;
- ator, domínio, resultado, ação e request ID são validados.

Aplicações não devem receber permissão para desabilitar triggers ou atuar como
superuser. A cadeia torna alterações detectáveis, mas não substitui backup,
controle de acesso, retenção ou exportação para armazenamento externo.

## Verificação

Com PostgreSQL disponível:

```text
pnpm test:audit-migration
```

O comando executa a migration em schema isolado, verifica cadeias por clínica e
prova que atualização, exclusão, truncate, ação inválida e idempotency key
duplicada são rejeitados. O CI executa esse gate com PostgreSQL 16.

Sem banco local, a sintaxe do verificador pode ser checada com:

```text
node --check scripts/verify-immutable-audit-log.mjs
```

## Operação e incidentes

- correlacione eventos por `request_id`; IDs externos acima de 200 caracteres
  são descartados e substituídos por um UUID seguro;
- consulte por `clinic_id` e `sequence` para preservar a ordem da cadeia;
- falha ao persistir evento de sucesso faz a requisição falhar, evitando
  confirmar ao chamador uma operação sem trilha;
- login negado preserva a resposta original mesmo se o banco de auditoria
  estiver indisponível;
- nunca corrija um evento existente: registre um novo evento de correção.

Rollback de schema é incompatível com a garantia de imutabilidade. Em produção,
use migration forward-fix e preserve a tabela. Política de retenção,
arquivamento legal e anonimização ainda precisa de aprovação explícita antes do
go-live.
