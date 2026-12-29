# PostgreSQL backup e restore

Este procedimento e obrigatorio antes do primeiro go-live. Homologacao e producao usam buckets/prefixos, databases, roles e secrets distintos.

## Pre-requisitos

- stack do ambiente em execucao com o servico `postgres` saudavel;
- `docker`, `docker compose` e `openssl` instalados na VPS;
- bucket S3-compatible fora da VPS com credenciais de escrita/leitura restritas;
- passphrase de criptografia armazenada como secret separado das credenciais PostgreSQL.

## Backup criptografado

```sh
ENV_FILE=/opt/cliniccortex/env/homolog.env \
BACKUP_ENCRYPTION_PASSPHRASE="$BACKUP_ENCRYPTION_PASSPHRASE" \
BACKUP_S3_ENDPOINT="$BACKUP_S3_ENDPOINT" \
BACKUP_S3_BUCKET="$BACKUP_S3_BUCKET" \
AWS_ACCESS_KEY_ID="$AWS_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$AWS_SECRET_ACCESS_KEY" \
sh infra/postgres/backup.sh
```

O script produz um dump custom PostgreSQL, criptografa com AES-256/PBKDF2 e envia apenas o artefato criptografado para armazenamento externo.

## Ensaio de restore em homologacao

O restore abaixo recusa qualquer env diferente de `APP_ENV=homolog`. Executa-lo em uma homologacao descartavel, validar login/clinica/agenda/billing/messaging e registrar data, objeto restaurado e evidencias de healthcheck.

```sh
ENV_FILE=/opt/cliniccortex/env/homolog.env \
BACKUP_OBJECT_KEY="cliniccortex/homolog/postgres-YYYYMMDDTHHMMSSZ.dump.enc" \
BACKUP_ENCRYPTION_PASSPHRASE="$BACKUP_ENCRYPTION_PASSPHRASE" \
BACKUP_S3_ENDPOINT="$BACKUP_S3_ENDPOINT" \
BACKUP_S3_BUCKET="$BACKUP_S3_BUCKET" \
AWS_ACCESS_KEY_ID="$AWS_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$AWS_SECRET_ACCESS_KEY" \
sh infra/postgres/restore-homolog.sh
```

## Ensaio local de desenvolvimento

Com o container `medcortex-postgres-dev` saudavel, o ensaio local cria um dump custom, restaura em um database descartavel, compara checksums de todas as tabelas e assinaturas da estrutura, executa uma prova transacional de escrita/leitura e remove somente o database e o archive temporarios:

```sh
pnpm test:backup-restore-local
```

O script descobre `POSTGRES_DB` e `POSTGRES_USER` no container, valida os identificadores e nunca restaura sobre o database de origem. Para outro nome de container, definir `MEDCORTEX_POSTGRES_CONTAINER`.

### Evidencia local de 2026-07-26

- origem preservada: `medCortex`, com 27 tabelas publicas;
- destino descartavel: `medcortex_restore_drill_20260726155835_23708`, removido ao final;
- dump custom validado: 193 entradas de catalogo;
- conteudo: checksums equivalentes para todas as 27 tabelas;
- estrutura: 41 FKs e 18 triggers, com assinaturas equivalentes de colunas, constraints, indices, sequencias e triggers;
- prova de escrita/leitura: concluida e revertida no destino;
- tempo do backup: 0,267 s;
- RTO tecnico de restore local: 0,572 s;
- duracao total do ensaio automatizado: 2,487 s;
- RPO do snapshot local: 0 s em relacao ao instante do dump.

Esses numeros sao evidencias de desenvolvimento em um dataset minimo. Eles nao definem o RPO/RTO operacional, nao validam armazenamento externo criptografado e nao substituem o ensaio em homologacao.

## Gate

O primeiro deploy de producao fica bloqueado ate existir evidencia de backup externo criptografado e restore funcional em homologacao. Restore de producao exige procedimento separado, janela aprovada e identificacao explicita do database alvo.
