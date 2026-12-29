export const AUDIT_DOMAINS = [
  "auth",
  "team",
  "integrations",
  "scheduling",
  "agent",
  "finance",
  "billing",
] as const;

export type AuditDomain = (typeof AUDIT_DOMAINS)[number];

export const AUDIT_ACTOR_TYPES = [
  "user",
  "system",
  "anonymous",
  "provider",
  "agent",
] as const;

export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export const AUDIT_OUTCOMES = ["success", "failure", "denied"] as const;

export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export interface AuditEventInput {
  readonly domain: AuditDomain;
  readonly action: string;
  readonly outcome: AuditOutcome;
  readonly actorType: AuditActorType;
  readonly requestId: string;
  readonly clinicId?: string;
  readonly actorId?: string;
  readonly targetType?: string;
  readonly targetId?: string;
  readonly idempotencyKey?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface AuditEventRecord {
  readonly id: string;
  readonly sequence: number;
  readonly eventHash: string;
  readonly createdAt: string;
}
