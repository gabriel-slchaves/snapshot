import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import pg from "pg";

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const database = process.env.POSTGRES_DATABASE || process.env.POSTGRES_DB;
  const password = process.env.POSTGRES_PASSWORD;
  if (!database || !password) return "";
  const user = process.env.POSTGRES_USER || "postgres";
  const host = process.env.POSTGRES_HOST || "127.0.0.1";
  const port = process.env.POSTGRES_PORT || "5432";
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(
    password
  )}@${host}:${port}/${encodeURIComponent(database)}`;
}

const databaseUrl = resolveDatabaseUrl();
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for the auth security flow test.");
}

const schema = `auth_security_${process.pid}_${Date.now()}`;
const pool = new pg.Pool({
  connectionString: databaseUrl,
  max: 4,
});

function hashToken(value) {
  return createHash("sha256").update(value).digest("hex");
}

await pool.query(`create schema ${schema}`);

try {
  await pool.query(`
    create table ${schema}.users (
      id uuid primary key,
      status text not null
    );
    create table ${schema}.sessions (
      id uuid primary key,
      user_id uuid not null references ${schema}.users(id),
      token_hash text not null unique,
      csrf_hash text not null,
      expires_at timestamptz not null,
      revoked_at timestamptz
    );
    create table ${schema}.password_reset_tokens (
      id uuid primary key,
      user_id uuid not null references ${schema}.users(id),
      token_hash text not null unique,
      expires_at timestamptz not null,
      consumed_at timestamptz
    );
    create table ${schema}.invitations (
      id uuid primary key,
      email text not null,
      token_hash text not null unique,
      expires_at timestamptz not null,
      consumed_at timestamptz
    );
  `);

  const activeUserId = randomUUID();
  const disabledUserId = randomUUID();
  await pool.query(
    `insert into ${schema}.users(id, status)
     values ($1, 'active'), ($2, 'disabled')`,
    [activeUserId, disabledUserId]
  );

  const activeSessionToken = "active-session-token";
  const activeCsrfToken = "active-csrf-token";
  const revokedSessionToken = "revoked-session-token";
  const expiredSessionToken = "expired-session-token";
  const disabledSessionToken = "disabled-session-token";
  await pool.query(
    `insert into ${schema}.sessions(
       id, user_id, token_hash, csrf_hash, expires_at, revoked_at
     ) values
       ($1, $2, $3, $4, now() + interval '1 hour', null),
       ($5, $2, $6, $4, now() + interval '1 hour', now()),
       ($7, $2, $8, $4, now() - interval '1 minute', null),
       ($9, $10, $11, $4, now() + interval '1 hour', null)`,
    [
      randomUUID(),
      activeUserId,
      hashToken(activeSessionToken),
      hashToken(activeCsrfToken),
      randomUUID(),
      hashToken(revokedSessionToken),
      randomUUID(),
      hashToken(expiredSessionToken),
      randomUUID(),
      disabledUserId,
      hashToken(disabledSessionToken),
    ]
  );

  async function visibleSession(token) {
    return pool.query(
      `select s.id
       from ${schema}.sessions s
       join ${schema}.users u on u.id = s.user_id
       where s.token_hash = $1
         and s.revoked_at is null
         and s.expires_at > now()
         and u.status <> 'disabled'`,
      [hashToken(token)]
    );
  }

  assert.equal((await visibleSession(activeSessionToken)).rowCount, 1);
  assert.equal((await visibleSession(revokedSessionToken)).rowCount, 0);
  assert.equal((await visibleSession(expiredSessionToken)).rowCount, 0);
  assert.equal((await visibleSession(disabledSessionToken)).rowCount, 0);

  const csrf = await pool.query(
    `select csrf_hash
     from ${schema}.sessions
     where token_hash = $1
       and revoked_at is null
       and expires_at > now()`,
    [hashToken(activeSessionToken)]
  );
  assert.equal(csrf.rows[0]?.csrf_hash, hashToken(activeCsrfToken));
  assert.notEqual(csrf.rows[0]?.csrf_hash, hashToken("wrong-csrf-token"));

  const resetToken = "single-use-reset-token";
  await pool.query(
    `insert into ${schema}.password_reset_tokens(
       id, user_id, token_hash, expires_at
     ) values ($1, $2, $3, now() + interval '1 hour')`,
    [randomUUID(), activeUserId, hashToken(resetToken)]
  );
  const claimResetSql = `
    update ${schema}.password_reset_tokens
       set consumed_at = now()
     where token_hash = $1
       and consumed_at is null
       and expires_at > now()
     returning id, user_id`;
  const resetClaims = await Promise.all([
    pool.query(claimResetSql, [hashToken(resetToken)]),
    pool.query(claimResetSql, [hashToken(resetToken)]),
  ]);
  assert.deepEqual(resetClaims.map(result => result.rowCount).sort(), [0, 1]);

  const invitationToken = "single-use-invitation-token";
  await pool.query(
    `insert into ${schema}.invitations(id, email, token_hash, expires_at)
     values ($1, $2, $3, now() + interval '72 hours')`,
    [randomUUID(), "invitee@example.test", hashToken(invitationToken)]
  );
  const claimInvitationSql = `
    update ${schema}.invitations
       set consumed_at = now()
     where token_hash = $1
       and consumed_at is null
       and expires_at > now()
     returning id, email`;
  const invitationClaims = await Promise.all([
    pool.query(claimInvitationSql, [hashToken(invitationToken)]),
    pool.query(claimInvitationSql, [hashToken(invitationToken)]),
  ]);
  assert.deepEqual(
    invitationClaims.map(result => result.rowCount).sort(),
    [0, 1]
  );

  process.stdout.write(
    "auth security flows: session, CSRF, reset and invitation single-use verified\n"
  );
} finally {
  await pool.query(`drop schema if exists ${schema} cascade`);
  await pool.end();
}
