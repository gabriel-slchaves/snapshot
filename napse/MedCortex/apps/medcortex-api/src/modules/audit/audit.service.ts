import { Injectable } from "@nestjs/common";
import type { PoolClient } from "pg";

import { sanitizeLogDetails } from "../../common/observability/log-redaction.js";
import { PostgresDatabase } from "../persistence/postgres/postgres.database.js";
import {
  AUDIT_ACTOR_TYPES,
  AUDIT_DOMAINS,
  AUDIT_OUTCOMES,
  type AuditEventInput,
  type AuditEventRecord,
} from "./audit.types.js";

interface AuditRow {
  id: string;
  sequence: string | number;
  event_hash: string;
  created_at: Date | string;
}

const ACTION_PATTERN = /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function invalidField(field: string): never {
  throw new Error(`Invalid audit ${field}.`);
}

function normalizeRequired(
  value: string,
  field: string,
  maxLength: number
): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    invalidField(field);
  }
  return normalized;
}

function normalizeOptional(
  value: string | undefined,
  field: string,
  maxLength: number
): string | undefined {
  if (value === undefined) return undefined;
  return normalizeRequired(value, field, maxLength);
}

function normalizeMetadata(
  metadata: Record<string, unknown> | undefined
): string {
  const sanitized = sanitizeLogDetails(metadata ?? {});
  if (
    sanitized === null ||
    typeof sanitized !== "object" ||
    Array.isArray(sanitized)
  ) {
    throw new Error("Invalid audit metadata.");
  }

  const serialized = JSON.stringify(sanitized);
  if (Buffer.byteLength(serialized, "utf8") > 16_384) {
    throw new Error("Audit metadata exceeds the size limit.");
  }
  return serialized;
}

function mapAuditRow(row: AuditRow): AuditEventRecord {
  const sequence = Number(row.sequence);
  if (!Number.isSafeInteger(sequence)) {
    throw new Error("Invalid audit sequence.");
  }

  const createdAt =
    row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  if (Number.isNaN(createdAt.getTime())) {
    throw new Error("Invalid audit timestamp.");
  }

  return {
    id: row.id,
    sequence,
    eventHash: row.event_hash,
    createdAt: createdAt.toISOString(),
  };
}

@Injectable()
export class AuditService {
  constructor(private readonly db: PostgresDatabase) {}

  record(input: AuditEventInput): Promise<AuditEventRecord> {
    return this.db.transaction(client => this.append(client, input));
  }

  async append(
    client: PoolClient,
    input: AuditEventInput
  ): Promise<AuditEventRecord> {
    if (!AUDIT_DOMAINS.includes(input.domain)) {
      invalidField("domain");
    }
    if (!AUDIT_ACTOR_TYPES.includes(input.actorType)) {
      invalidField("actor type");
    }
    if (!AUDIT_OUTCOMES.includes(input.outcome)) {
      invalidField("outcome");
    }

    const action = normalizeRequired(input.action, "action", 100);
    if (!ACTION_PATTERN.test(action)) {
      invalidField("action");
    }
    const requestId = normalizeRequired(input.requestId, "request ID", 200);
    const clinicId = normalizeOptional(input.clinicId, "clinic ID", 36);
    if (clinicId && !UUID_PATTERN.test(clinicId)) {
      invalidField("clinic ID");
    }
    const actorId = normalizeOptional(input.actorId, "actor ID", 200);
    if (
      (input.actorType === "user" ||
        input.actorType === "provider" ||
        input.actorType === "agent") &&
      !actorId
    ) {
      invalidField("actor ID");
    }
    const targetType = normalizeOptional(input.targetType, "target type", 100);
    const targetId = normalizeOptional(input.targetId, "target ID", 200);
    const idempotencyKey = normalizeOptional(
      input.idempotencyKey,
      "idempotency key",
      300
    );
    const metadata = normalizeMetadata(input.metadata);

    const inserted = await client.query<AuditRow>(
      `insert into audit_log (
         clinic_id, actor_id, actor_type, domain, action, outcome,
         target_type, target_id, request_id, idempotency_key, metadata
       )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
       on conflict (idempotency_key)
         where idempotency_key is not null
       do nothing
       returning id, sequence, event_hash, created_at`,
      [
        clinicId ?? null,
        actorId ?? null,
        input.actorType,
        input.domain,
        action,
        input.outcome,
        targetType ?? null,
        targetId ?? null,
        requestId,
        idempotencyKey ?? null,
        metadata,
      ]
    );

    let row = inserted.rows[0];
    if (!row && idempotencyKey) {
      const existing = await client.query<AuditRow>(
        `select id, sequence, event_hash, created_at
           from audit_log
          where idempotency_key = $1`,
        [idempotencyKey]
      );
      row = existing.rows[0];
    }

    if (!row) {
      throw new Error("Audit event was not persisted.");
    }
    return mapAuditRow(row);
  }
}
