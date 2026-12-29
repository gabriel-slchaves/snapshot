import { spawnSync } from "node:child_process";
import { performance } from "node:perf_hooks";

const container =
  process.env.MEDCORTEX_POSTGRES_CONTAINER ?? "medcortex-postgres-dev";
const identifierPattern = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;

const runDocker = (args, { input } = {}) => {
  const result = spawnSync("docker", args, {
    encoding: "utf8",
    input,
    windowsHide: true,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const details = (result.stderr || result.stdout || "").trim();
    throw new Error(
      `docker ${args.slice(0, 3).join(" ")} falhou${details ? `: ${details}` : ""}`
    );
  }

  return result.stdout.trim();
};

const readContainerEnv = name =>
  runDocker(["exec", container, "printenv", name]);

const assertIdentifier = (value, label) => {
  if (!identifierPattern.test(value)) {
    throw new Error(`${label} não é um identificador PostgreSQL seguro`);
  }
};

const psql = (database, sql) =>
  runDocker(
    [
      "exec",
      "-i",
      container,
      "psql",
      "-X",
      "-q",
      "-A",
      "-t",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      databaseUser,
      "-d",
      database,
    ],
    { input: sql }
  );

const checksumLines = value =>
  value
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

const tableChecksumSql = `
create temp table drill_checksums (
  table_name text,
  row_count bigint,
  checksum text
);

do $do$
declare
  relation record;
begin
  for relation in
    select schemaname, tablename
    from pg_tables
    where schemaname = 'public'
    order by tablename
  loop
    execute format(
      'insert into drill_checksums
       select %L,
              count(*),
              md5(coalesce(string_agg(md5(row_to_json(row_value)::text), ''''
                  order by md5(row_to_json(row_value)::text)), ''''))
       from %I.%I row_value',
      relation.tablename,
      relation.schemaname,
      relation.tablename
    );
  end loop;
end
$do$;

select table_name || '|' || row_count || '|' || checksum
from drill_checksums
order by table_name;
`;

const structureSignatureSql = `
select 'columns|' || md5(coalesce(string_agg(
  concat_ws('|', table_name, column_name, ordinal_position, data_type, udt_name,
    is_nullable, coalesce(column_default, '')),
  E'\\n' order by table_name, ordinal_position
), ''))
from information_schema.columns
where table_schema = 'public'
union all
select 'constraints|' || md5(coalesce(string_agg(
  concat_ws('|', constraint_row.conrelid::regclass::text, constraint_row.contype,
    pg_get_constraintdef(constraint_row.oid, true)),
  E'\\n' order by constraint_row.conrelid::regclass::text, constraint_row.contype,
    pg_get_constraintdef(constraint_row.oid, true)
), ''))
from pg_constraint constraint_row
join pg_namespace namespace_row on namespace_row.oid = constraint_row.connamespace
where namespace_row.nspname = 'public'
union all
select 'indexes|' || md5(coalesce(string_agg(
  concat_ws('|', tablename, indexname, indexdef),
  E'\\n' order by tablename, indexname
), ''))
from pg_indexes
where schemaname = 'public'
union all
select 'triggers|' || md5(coalesce(string_agg(
  pg_get_triggerdef(trigger_row.oid, true),
  E'\\n' order by pg_get_triggerdef(trigger_row.oid, true)
), ''))
from pg_trigger trigger_row
join pg_class relation_row on relation_row.oid = trigger_row.tgrelid
join pg_namespace namespace_row on namespace_row.oid = relation_row.relnamespace
where namespace_row.nspname = 'public'
  and not trigger_row.tgisinternal
union all
select 'sequences|' || md5(coalesce(string_agg(
  concat_ws('|', sequencename, start_value, min_value, max_value, increment_by,
    cycle, cache_size, last_value),
  E'\\n' order by sequencename
), ''))
from pg_sequences
where schemaname = 'public'
order by 1;
`;

const databaseName = readContainerEnv("POSTGRES_DB");
const databaseUser = readContainerEnv("POSTGRES_USER");

assertIdentifier(databaseName, "POSTGRES_DB");
assertIdentifier(databaseUser, "POSTGRES_USER");

const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const targetDatabase = `medcortex_restore_drill_${timestamp}_${process.pid}`;
const dumpPath = `/tmp/${targetDatabase}.dump`;

assertIdentifier(targetDatabase, "Banco descartável");
if (targetDatabase === databaseName) {
  throw new Error("O banco descartável não pode ser o banco de origem");
}

let targetCreated = false;
let report;
let failure;
const drillStartedAt = performance.now();

try {
  const health = runDocker([
    "inspect",
    "--format",
    "{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}",
    container,
  ]);

  if (health !== "healthy" && health !== "running") {
    throw new Error(`Container PostgreSQL indisponível: ${health}`);
  }

  const existingTarget = psql(
    "postgres",
    `select count(*) from pg_database where datname = '${targetDatabase}';`
  );
  if (existingTarget !== "0") {
    throw new Error(`O banco descartável ${targetDatabase} já existe`);
  }

  const sourceTables = checksumLines(psql(databaseName, tableChecksumSql));
  const sourceStructure = checksumLines(
    psql(databaseName, structureSignatureSql)
  );

  const backupStartedAt = performance.now();
  runDocker([
    "exec",
    container,
    "pg_dump",
    "-U",
    databaseUser,
    "-d",
    databaseName,
    "--format=custom",
    "--no-owner",
    "--no-privileges",
    `--file=${dumpPath}`,
  ]);
  const backupDurationMs = performance.now() - backupStartedAt;

  const archiveCatalog = runDocker([
    "exec",
    container,
    "pg_restore",
    "--list",
    dumpPath,
  ]);
  if (!archiveCatalog.includes("TOC Entries:")) {
    throw new Error("O catálogo do backup custom não pôde ser validado");
  }

  runDocker([
    "exec",
    container,
    "createdb",
    "-U",
    databaseUser,
    targetDatabase,
  ]);
  targetCreated = true;

  const restoreStartedAt = performance.now();
  runDocker([
    "exec",
    container,
    "pg_restore",
    "-U",
    databaseUser,
    "-d",
    targetDatabase,
    "--no-owner",
    "--no-privileges",
    "--exit-on-error",
    dumpPath,
  ]);
  const restoreDurationMs = performance.now() - restoreStartedAt;

  const targetTables = checksumLines(psql(targetDatabase, tableChecksumSql));
  const targetStructure = checksumLines(
    psql(targetDatabase, structureSignatureSql)
  );

  if (JSON.stringify(sourceTables) !== JSON.stringify(targetTables)) {
    throw new Error("Os checksums das tabelas restauradas divergem da origem");
  }
  if (JSON.stringify(sourceStructure) !== JSON.stringify(targetStructure)) {
    throw new Error("A estrutura restaurada diverge da origem");
  }

  const sentinel = psql(
    targetDatabase,
    `
begin;
create table public.restore_drill_sentinel (
  id integer primary key,
  value text not null
);
insert into public.restore_drill_sentinel values (1, 'ok');
select value from public.restore_drill_sentinel where id = 1;
rollback;
`
  );
  if (sentinel !== "ok") {
    throw new Error("A prova de escrita e leitura no banco restaurado falhou");
  }

  report = {
    status: "passed",
    environment: "local-development",
    sourceDatabase: databaseName,
    disposableDatabase: targetDatabase,
    publicTablesValidated: sourceTables.length,
    structureSignaturesValidated: sourceStructure.length,
    backupFormat: "PostgreSQL custom",
    backupDurationSeconds: Number((backupDurationMs / 1000).toFixed(3)),
    technicalRestoreRtoSeconds: Number((restoreDurationMs / 1000).toFixed(3)),
    snapshotRpoSeconds: 0,
    snapshotRpoScope:
      "Sem perda em relação ao instante do dump; não define o RPO operacional.",
    validations: [
      "catálogo do archive",
      "checksums de todas as tabelas",
      "colunas, constraints, índices, sequências e triggers",
      "escrita e leitura transacional",
    ],
  };
} catch (error) {
  failure = error;
} finally {
  const cleanupErrors = [];

  if (targetCreated) {
    try {
      runDocker([
        "exec",
        container,
        "dropdb",
        "-U",
        databaseUser,
        "--force",
        targetDatabase,
      ]);
    } catch (error) {
      cleanupErrors.push(error);
    }
  }

  try {
    runDocker(["exec", container, "rm", "-f", dumpPath]);
  } catch (error) {
    cleanupErrors.push(error);
  }

  if (report) {
    report.drillDurationSeconds = Number(
      ((performance.now() - drillStartedAt) / 1000).toFixed(3)
    );
    report.disposableDatabaseRemoved =
      targetCreated && cleanupErrors.length === 0;
    report.temporaryArchiveRemoved = cleanupErrors.length === 0;
  }

  if (!failure && cleanupErrors.length > 0) {
    failure = new AggregateError(
      cleanupErrors,
      "O ensaio passou, mas a limpeza dos recursos descartáveis falhou"
    );
  }
}

if (failure) {
  console.error(failure.message);
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(report, null, 2));
}
