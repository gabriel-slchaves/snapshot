import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";

const { resolveDatabaseUrl } = await import(
  "../apps/medcortex-api/dist/database-url.js"
);
const baseDatabaseUrl = resolveDatabaseUrl();

const schema = `agent_reliability_${process.pid}_${randomUUID()
  .replaceAll("-", "")
  .slice(0, 12)}`;
const schemaPattern = /^[a-z][a-z0-9_]{0,62}$/;
if (!schemaPattern.test(schema)) {
  throw new Error("Generated an invalid reliability schema name.");
}

const admin = new pg.Client({
  connectionString: baseDatabaseUrl,
  ssl:
    String(process.env.DATABASE_SSL || "").toLowerCase() === "true"
      ? { rejectUnauthorized: false }
      : undefined,
});
let database;

function buildConfirmation(service, toolName, args) {
  const challenge = service.prepareConfirmation(toolName, args);
  const now = Date.now();
  return {
    confirmationId: `reliability-${challenge.argumentsHash.slice(0, 16)}`,
    toolName,
    argumentsHash: challenge.argumentsHash,
    confirmedBy: "user",
    confirmedAt: new Date(now - 1_000).toISOString(),
    expiresAt: new Date(now + 14 * 60_000).toISOString(),
  };
}

async function count(databaseInstance, sql, values) {
  const result = await databaseInstance.query(sql, values);
  return Number(result.rows[0]?.count ?? 0);
}

await admin.connect();
try {
  await admin.query(`create schema "${schema}"`);
  const isolatedUrl = new URL(baseDatabaseUrl);
  isolatedUrl.searchParams.set("options", `-c search_path=${schema},public`);
  process.env.DATABASE_URL = isolatedUrl.toString();
  process.env.PGOPTIONS = `-c search_path=${schema},public`;
  process.env.DATABASE_SSL =
    String(process.env.DATABASE_SSL || "").toLowerCase() === "true"
      ? "true"
      : "false";

  const isolationProbe = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl:
      process.env.DATABASE_SSL === "true"
        ? { rejectUnauthorized: false }
        : undefined,
  });
  await isolationProbe.connect();
  try {
    const searchPath = await isolationProbe.query("show search_path");
    assert.match(
      String(searchPath.rows[0]?.search_path),
      new RegExp(`^${schema}`)
    );
  } finally {
    await isolationProbe.end();
  }

  const { applySqlFiles } = await import(
    "../apps/medcortex-api/dist/modules/persistence/postgres/migrate.js"
  );
  await applySqlFiles("migrations");

  const { PostgresDatabase } = await import(
    "../apps/medcortex-api/dist/modules/persistence/postgres/postgres.database.js"
  );
  const { PostgresClinicOperationsAdapter } = await import(
    "../apps/medcortex-api/dist/modules/clinic-operations/infrastructure/postgres-clinic-operations.adapter.js"
  );
  const { SchedulingUseCases, SchedulingIdempotencyConflictError } =
    await import(
      "../apps/medcortex-api/dist/modules/clinic-operations/application/scheduling.use-cases.js"
    );
  const { AuditService } = await import(
    "../apps/medcortex-api/dist/modules/audit/audit.service.js"
  );
  const { AgentToolService } = await import(
    "../apps/medcortex-api/dist/modules/ai-agent/application/agent-tool.service.js"
  );
  const { PostgresMessagingAdapter } = await import(
    "../apps/medcortex-api/dist/modules/messaging/infrastructure/postgres-messaging.adapter.js"
  );

  database = new PostgresDatabase();
  const clinicId = randomUUID();
  const userId = randomUUID();
  const memberId = randomUUID();
  const patientId = randomUUID();
  const serviceId = randomUUID();
  const connectionId = randomUUID();

  await database.query(
    `insert into plans(id,name,price_brl,max_doctors,max_secretaries,max_patients)
     values ('professional','professional',697,5,1,-1)`
  );
  await database.query(
    `insert into users(id,email,full_name,status)
     values ($1,$2,'Reliability Professional','active')`,
    [userId, `reliability-${userId}@example.test`]
  );
  await database.query(
    `insert into clinics(
       id,name,slug,desired_plan,timezone,operation_hours,operation_days
     ) values ($1,'Reliability Clinic',$2,'professional','America/Sao_Paulo',$3::jsonb,$4::text[])`,
    [
      clinicId,
      `reliability-${clinicId}`,
      JSON.stringify({
        mon: { enabled: true, start: "08:00", end: "18:00" },
      }),
      ["monday"],
    ]
  );
  await database.query(
    `insert into clinic_members(
       id,clinic_id,user_id,role,is_admin,area_id,specialties
     ) values ($1,$2,$3,'owner',true,'medicina',array['Clínica Geral'])`,
    [memberId, clinicId, userId]
  );
  await database.query(
    `insert into clinic_entitlements(
       clinic_id,plan_key,status,max_doctors,max_secretaries,max_patients
     ) values ($1,'professional','active',5,1,-1)`,
    [clinicId]
  );
  await database.query(
    `insert into patients(id,clinic_id,full_name)
     values ($1,$2,'Reliability Patient')`,
    [patientId, clinicId]
  );
  await database.query(
    `insert into services(
       id,clinic_id,name,mode,duration_minutes,price_brl
     ) values ($1,$2,'Reliability Consultation','in_person',30,100)`,
    [serviceId, clinicId]
  );

  const schedulingAdapter = new PostgresClinicOperationsAdapter(database);
  const agentTools = new AgentToolService(
    new SchedulingUseCases(schedulingAdapter),
    new AuditService(database)
  );
  const startsAt = "2030-01-07T13:00:00.000Z";
  const endsAt = "2030-01-07T13:30:00.000Z";
  const args = {
    patientId,
    professionalId: memberId,
    serviceId,
    startsAt,
    endsAt,
    type: "in_person",
  };
  const trustedContext = {
    clinicId,
    actorId: "agent-reliability",
    channel: "whatsapp",
    requestId: "reliability-same-command",
    idempotencyKey: "reliability-same-command",
  };
  const trustedConfirmation = buildConfirmation(
    agentTools,
    "schedule_appointment",
    args
  );

  const concurrent = await Promise.all([
    agentTools.invoke(
      "schedule_appointment",
      args,
      trustedContext,
      trustedConfirmation
    ),
    agentTools.invoke(
      "schedule_appointment",
      args,
      trustedContext,
      trustedConfirmation
    ),
  ]);
  assert.deepEqual(concurrent.map(result => result.outcome).sort(), [
    "executed",
    "replayed",
  ]);
  const retry = await agentTools.invoke(
    "schedule_appointment",
    args,
    trustedContext,
    trustedConfirmation
  );
  assert.equal(retry.outcome, "replayed");
  assert.equal(
    await count(
      database,
      "select count(*) from appointments where clinic_id=$1 and starts_at=$2",
      [clinicId, startsAt]
    ),
    1
  );
  assert.equal(
    await count(
      database,
      "select count(*) from scheduling_commands where clinic_id=$1 and idempotency_key=$2",
      [clinicId, trustedContext.idempotencyKey]
    ),
    1
  );

  const changedArgs = { ...args, notes: "changed payload" };
  await assert.rejects(
    agentTools.invoke(
      "schedule_appointment",
      changedArgs,
      trustedContext,
      buildConfirmation(agentTools, "schedule_appointment", changedArgs)
    ),
    error => error instanceof SchedulingIdempotencyConflictError
  );
  assert.equal(
    await count(
      database,
      "select count(*) from appointments where clinic_id=$1 and starts_at=$2",
      [clinicId, startsAt]
    ),
    1
  );

  const competingArgs = {
    ...args,
    startsAt: "2030-01-07T14:00:00.000Z",
    endsAt: "2030-01-07T14:30:00.000Z",
  };
  const competingConfirmation = buildConfirmation(
    agentTools,
    "schedule_appointment",
    competingArgs
  );
  const competing = await Promise.allSettled([
    agentTools.invoke(
      "schedule_appointment",
      competingArgs,
      {
        ...trustedContext,
        requestId: "reliability-slot-a",
        idempotencyKey: "reliability-slot-a",
      },
      competingConfirmation
    ),
    agentTools.invoke(
      "schedule_appointment",
      competingArgs,
      {
        ...trustedContext,
        requestId: "reliability-slot-b",
        idempotencyKey: "reliability-slot-b",
      },
      competingConfirmation
    ),
  ]);
  assert.equal(
    competing.filter(result => result.status === "fulfilled").length,
    1
  );
  assert.equal(
    competing.filter(result => result.status === "rejected").length,
    1
  );
  assert.equal(
    await count(
      database,
      "select count(*) from appointments where clinic_id=$1 and starts_at=$2",
      [clinicId, competingArgs.startsAt]
    ),
    1
  );

  await database.query(
    `insert into whatsapp_connections(id,clinic_id,provider)
     values ($1,$2,'meta_cloud_api')`,
    [connectionId, clinicId]
  );
  const inbound = await database.query(
    `insert into whatsapp_messages(
       clinic_id,connection_id,provider,provider_message_id,contact_wa_id,
       from_me,message_type,text_body,raw_json,received_at
     ) values ($1,$2,'meta_cloud_api',$3,'5511999999999',false,'text','Olá','{}'::jsonb,now())
     returning id`,
    [clinicId, connectionId, `provider-${randomUUID()}`]
  );
  const job = await database.query(
    `insert into whatsapp_conversation_jobs(
       clinic_id,connection_id,source_message_id,contact_wa_id
     ) values ($1,$2,$3,'5511999999999')
     returning id`,
    [clinicId, connectionId, inbound.rows[0].id]
  );
  const outboundInput = {
    clinic_id: clinicId,
    connection_id: connectionId,
    provider: "meta_cloud_api",
    provider_message_id: null,
    contact_wa_id: "5511999999999",
    from_me: true,
    message_type: "text",
    text_body: "Reliability outbound",
    raw_json: {},
    received_at: new Date().toISOString(),
    reply_to_message_id: inbound.rows[0].id,
    origin_job_id: job.rows[0].id,
    agent_run_id: null,
    send_state: "dispatching",
  };
  const messaging = new PostgresMessagingAdapter(database);
  const outboundClaims = await Promise.all([
    messaging.createOutboundDraft(outboundInput),
    messaging.createOutboundDraft(outboundInput),
  ]);
  assert.deepEqual(outboundClaims.map(claim => claim?.dispatchClaimed).sort(), [
    false,
    true,
  ]);
  assert.equal(
    await count(
      database,
      "select count(*) from whatsapp_messages where origin_job_id=$1",
      [job.rows[0].id]
    ),
    1
  );

  process.stdout.write(
    "agent reliability: concurrency, replay, provider retry and outbound deduplication verified\n"
  );
} finally {
  await database?.onModuleDestroy().catch(() => undefined);
  await admin.query(`drop schema if exists "${schema}" cascade`);
  await admin.end();
}
