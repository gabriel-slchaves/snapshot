import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for the immutable audit log test.");
}

const client = new pg.Client({ connectionString: databaseUrl });
const schema = `audit_log_${process.pid}`;
const migration = await readFile(
  new URL(
    "../apps/medcortex-api/sql/migrations/0006_immutable_audit_log.sql",
    import.meta.url
  ),
  "utf8"
);
const billingDomainMigration = await readFile(
  new URL(
    "../apps/medcortex-api/sql/migrations/0007_separate_billing_audit_domain.sql",
    import.meta.url
  ),
  "utf8"
);

let savepointCounter = 0;

async function expectSqlState(sql, values, expectedCode) {
  const savepoint = `expected_audit_error_${(savepointCounter += 1)}`;
  await client.query(`savepoint ${savepoint}`);
  try {
    await client.query(sql, values);
  } catch (error) {
    await client.query(`rollback to savepoint ${savepoint}`);
    await client.query(`release savepoint ${savepoint}`);
    assert.equal(error?.code, expectedCode);
    return;
  }

  await client.query(`rollback to savepoint ${savepoint}`);
  await client.query(`release savepoint ${savepoint}`);
  assert.fail(`Expected PostgreSQL error ${expectedCode}.`);
}

await client.connect();
try {
  await client.query("begin");
  await client.query(`create schema ${schema}`);
  await client.query(`set local search_path to ${schema}, public`);
  await client.query(migration);
  await client.query(billingDomainMigration);

  const clinicA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const clinicB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const insertSql = `
    insert into audit_log (
      clinic_id, actor_id, actor_type, domain, action, outcome,
      target_type, target_id, request_id, idempotency_key, metadata
    )
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)`;

  await client.query(insertSql, [
    clinicA,
    "user-1",
    "user",
    "auth",
    "auth.login",
    "success",
    "session",
    "session-1",
    "request-1",
    "audit-auth-a-1",
    JSON.stringify({ channel: "web" }),
  ]);
  await client.query(insertSql, [
    clinicA,
    "user-2",
    "user",
    "auth",
    "auth.logout",
    "success",
    "session",
    "session-2",
    "request-2",
    "audit-auth-a-2",
    JSON.stringify({ channel: "mobile" }),
  ]);
  await client.query(insertSql, [
    clinicB,
    "admin-1",
    "user",
    "team",
    "team.member_created",
    "success",
    "member",
    "member-1",
    "request-3",
    "audit-team-b-1",
    JSON.stringify({ role: "doctor" }),
  ]);
  await client.query(insertSql, [
    clinicA,
    "owner-1",
    "user",
    "billing",
    "billing.subscription_started",
    "success",
    "subscription",
    "subscription-1",
    "request-billing-1",
    "audit-billing-a-1",
    JSON.stringify({ planId: "essencial" }),
  ]);
  await client.query(insertSql, [
    null,
    "scheduler",
    "system",
    "integrations",
    "integrations.sync_started",
    "success",
    "sync",
    "sync-1",
    "request-4",
    "audit-system-1",
    JSON.stringify({ provider: "calendar" }),
  ]);

  const auditRows = await client.query(
    `select sequence, event_hash, previous_hash, clinic_id
       from audit_log
      order by sequence`
  );
  assert.equal(auditRows.rowCount, 5);

  for (const row of auditRows.rows) {
    assert.match(row.event_hash, /^[0-9a-f]{64}$/);
  }
  const verifiedHashes = await client.query(
    `select count(*)::int as count
       from audit_log
      where event_hash = lower(
        encode(
          digest(
            convert_to(
              jsonb_build_object(
                'sequence', sequence,
                'id', id,
                'clinicId', clinic_id,
                'actorId', actor_id,
                'actorType', actor_type,
                'domain', domain,
                'action', action,
                'outcome', outcome,
                'targetType', target_type,
                'targetId', target_id,
                'requestId', request_id,
                'idempotencyKey', idempotency_key,
                'metadata', metadata,
                'previousHash', previous_hash,
                'createdAt', extract(epoch from created_at)::text
              )::text,
              'UTF8'
            ),
            'sha256'
          ),
          'hex'
        )
      )`
  );
  assert.equal(verifiedHashes.rows[0].count, 5);
  assert.equal(auditRows.rows[0].clinic_id, clinicA);
  assert.equal(auditRows.rows[0].previous_hash, null);
  assert.equal(auditRows.rows[1].previous_hash, auditRows.rows[0].event_hash);
  assert.equal(auditRows.rows[2].clinic_id, clinicB);
  assert.equal(auditRows.rows[2].previous_hash, null);
  assert.equal(auditRows.rows[3].clinic_id, clinicA);
  assert.equal(auditRows.rows[3].previous_hash, auditRows.rows[1].event_hash);
  assert.equal(auditRows.rows[4].clinic_id, null);
  assert.equal(auditRows.rows[4].previous_hash, null);

  await expectSqlState(
    "update audit_log set action = $1 where sequence = $2",
    ["auth.login", 1],
    "55000"
  );
  await expectSqlState(
    "delete from audit_log where sequence = $1",
    [2],
    "55000"
  );
  await expectSqlState("truncate table audit_log", [], "55000");
  await expectSqlState(
    insertSql,
    [
      clinicA,
      "user-3",
      "user",
      "auth",
      "auth.login",
      "failure",
      "session",
      "session-3",
      "request-5",
      "audit-auth-a-1",
      JSON.stringify({}),
    ],
    "23505"
  );
  await expectSqlState(
    insertSql,
    [
      clinicB,
      "user-4",
      "user",
      "team",
      "Team.MemberCreated",
      "success",
      "member",
      "member-2",
      "request-6",
      "audit-team-b-2",
      JSON.stringify({}),
    ],
    "23514"
  );

  const count = await client.query(
    "select count(*)::int as count from audit_log"
  );
  assert.equal(count.rows[0].count, 5);

  process.stdout.write(
    "immutable audit log migration: append-only triggers and hash chains verified\n"
  );
} finally {
  await client.query("rollback").catch(() => undefined);
  await client.end();
}
