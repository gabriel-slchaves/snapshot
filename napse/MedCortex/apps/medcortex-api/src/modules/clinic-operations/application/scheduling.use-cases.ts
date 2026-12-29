import { createHash } from "node:crypto";

import type {
  AvailabilityQuery,
  AvailabilityResult,
  CancelPayload,
  ConfirmPayload,
  IdempotentSchedulingCommandResult,
  ReschedulePayload,
  SchedulePayload,
  SchedulingActorType,
  SchedulingChannel,
  SchedulingCommandContext,
  SchedulingCommandEnvelope,
  SchedulingCommandName,
  SchedulingCommandSuccess,
  SchedulingPort,
} from "./scheduling.port.js";

export class SchedulingValidationError extends Error {
  readonly code = "SCHEDULING_VALIDATION_ERROR" as const;

  constructor(
    readonly field: string,
    message: string
  ) {
    super(message);
    this.name = "SchedulingValidationError";
  }
}

export class SchedulingIdempotencyConflictError extends Error {
  readonly code = "SCHEDULING_IDEMPOTENCY_CONFLICT" as const;

  constructor(readonly existingCommand: SchedulingCommandName) {
    super(
      `A chave de idempotência já foi usada pelo comando "${existingCommand}".`
    );
    this.name = "SchedulingIdempotencyConflictError";
  }
}

type JsonPrimitive = string | number | boolean | null;
type CanonicalValue =
  | JsonPrimitive
  | CanonicalValue[]
  | { [key: string]: CanonicalValue };

function canonicalize(value: unknown): CanonicalValue | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) {
      throw new SchedulingValidationError(
        "payload",
        "O payload contém uma data inválida."
      );
    }
    return value.toISOString();
  }
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new SchedulingValidationError(
        "payload",
        "O payload contém um número inválido."
      );
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(item => canonicalize(item) ?? null);
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new SchedulingValidationError(
        "payload",
        "O payload contém um objeto não suportado."
      );
    }
    const result: Record<string, CanonicalValue> = {};
    for (const key of Object.keys(value).sort()) {
      const item = canonicalize((value as Record<string, unknown>)[key]);
      if (item !== undefined) result[key] = item;
    }
    return result;
  }
  throw new SchedulingValidationError(
    "payload",
    `O payload contém um valor não suportado: ${typeof value}.`
  );
}

export function computeSchedulingPayloadHash(
  value: Record<string, unknown>
): string {
  const canonical = canonicalize(value);
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

const MAX_SCOPE_LENGTH = 128;
const MAX_IDEMPOTENCY_KEY_LENGTH = 256;
const MAX_NOTES_LENGTH = 4_000;
const MAX_REASON_LENGTH = 500;
const MIN_INTERVAL_MS = 5 * 60_000;
const MAX_INTERVAL_MS = 600 * 60_000;

const ACTOR_TYPES: ReadonlySet<string> = new Set<SchedulingActorType>([
  "user",
  "agent",
  "system",
]);
const CHANNELS: ReadonlySet<string> = new Set<SchedulingChannel>([
  "dashboard",
  "agenda",
  "chat",
  "whatsapp",
  "api",
]);

function assertBoundedString(
  value: unknown,
  field: string,
  maxLength: number
): asserts value is string {
  if (typeof value !== "string" || !value.trim()) {
    throw new SchedulingValidationError(field, `${field} é obrigatório.`);
  }
  if (value !== value.trim()) {
    throw new SchedulingValidationError(
      field,
      `${field} não pode conter espaços nas extremidades.`
    );
  }
  if (value.length > maxLength) {
    throw new SchedulingValidationError(
      field,
      `${field} deve ter no máximo ${maxLength} caracteres.`
    );
  }
}

function assertOptionalString(
  value: unknown,
  field: string,
  maxLength: number
) {
  if (value === undefined || value === null) return;
  if (typeof value !== "string" || value.length > maxLength) {
    throw new SchedulingValidationError(
      field,
      `${field} deve ter no máximo ${maxLength} caracteres.`
    );
  }
}

function assertInterval(startsAt: unknown, endsAt: unknown) {
  if (!(startsAt instanceof Date) || !Number.isFinite(startsAt.getTime())) {
    throw new SchedulingValidationError(
      "startsAt",
      "A data inicial é inválida."
    );
  }
  if (!(endsAt instanceof Date) || !Number.isFinite(endsAt.getTime())) {
    throw new SchedulingValidationError("endsAt", "A data final é inválida.");
  }
  const duration = endsAt.getTime() - startsAt.getTime();
  if (duration < MIN_INTERVAL_MS || duration > MAX_INTERVAL_MS) {
    throw new SchedulingValidationError(
      "endsAt",
      "O intervalo deve ter entre 5 e 600 minutos."
    );
  }
}

function assertContext(context: SchedulingCommandContext) {
  assertBoundedString(context?.clinicId, "clinicId", MAX_SCOPE_LENGTH);
  if (!context?.actor || !ACTOR_TYPES.has(context.actor.type)) {
    throw new SchedulingValidationError(
      "actor.type",
      "O tipo do ator é inválido."
    );
  }
  assertBoundedString(context.actor.id, "actor.id", MAX_SCOPE_LENGTH);
  if (!CHANNELS.has(context.channel)) {
    throw new SchedulingValidationError(
      "channel",
      "O canal do comando é inválido."
    );
  }
  assertBoundedString(
    context.idempotencyKey,
    "idempotencyKey",
    MAX_IDEMPOTENCY_KEY_LENGTH
  );
}

function unwrapCommandResult(
  result: IdempotentSchedulingCommandResult
): SchedulingCommandSuccess {
  if (result.outcome === "conflict") {
    throw new SchedulingIdempotencyConflictError(result.existingCommand);
  }
  return result;
}

export interface ScheduleInput {
  readonly context: SchedulingCommandContext;
  readonly payload: SchedulePayload;
}

export interface ConfirmInput {
  readonly context: SchedulingCommandContext;
  readonly payload: ConfirmPayload;
}

export interface RescheduleInput {
  readonly context: SchedulingCommandContext;
  readonly payload: ReschedulePayload;
}

export interface CancelInput {
  readonly context: SchedulingCommandContext;
  readonly payload: CancelPayload;
}

export class SchedulingUseCases {
  constructor(private readonly port: SchedulingPort) {}

  async checkAvailability(
    query: AvailabilityQuery
  ): Promise<AvailabilityResult> {
    assertBoundedString(query?.clinicId, "clinicId", MAX_SCOPE_LENGTH);
    assertBoundedString(query?.serviceId, "serviceId", MAX_SCOPE_LENGTH);
    if (query.professionalId != null) {
      assertBoundedString(
        query.professionalId,
        "professionalId",
        MAX_SCOPE_LENGTH
      );
    }
    assertInterval(query.startsAt, query.endsAt);
    return this.port.checkAvailability(query);
  }

  async schedule(input: ScheduleInput) {
    assertBoundedString(
      input?.payload?.patientId,
      "patientId",
      MAX_SCOPE_LENGTH
    );
    assertBoundedString(
      input?.payload?.serviceId,
      "serviceId",
      MAX_SCOPE_LENGTH
    );
    if (input.payload.professionalId != null) {
      assertBoundedString(
        input.payload.professionalId,
        "professionalId",
        MAX_SCOPE_LENGTH
      );
    }
    assertBoundedString(input.payload.type, "type", MAX_SCOPE_LENGTH);
    assertOptionalString(input.payload.notes, "notes", MAX_NOTES_LENGTH);
    assertInterval(input.payload.startsAt, input.payload.endsAt);
    return this.execute(input.context, {
      command: "schedule",
      payload: input.payload,
    });
  }

  async confirm(input: ConfirmInput) {
    assertBoundedString(
      input?.payload?.appointmentId,
      "appointmentId",
      MAX_SCOPE_LENGTH
    );
    return this.execute(input.context, {
      command: "confirm",
      payload: input.payload,
    });
  }

  async reschedule(input: RescheduleInput) {
    assertBoundedString(
      input?.payload?.appointmentId,
      "appointmentId",
      MAX_SCOPE_LENGTH
    );
    if (input.payload.professionalId != null) {
      assertBoundedString(
        input.payload.professionalId,
        "professionalId",
        MAX_SCOPE_LENGTH
      );
    }
    assertOptionalString(input.payload.notes, "notes", MAX_NOTES_LENGTH);
    assertInterval(input.payload.startsAt, input.payload.endsAt);
    return this.execute(input.context, {
      command: "reschedule",
      payload: input.payload,
    });
  }

  async cancel(input: CancelInput) {
    assertBoundedString(
      input?.payload?.appointmentId,
      "appointmentId",
      MAX_SCOPE_LENGTH
    );
    assertOptionalString(input.payload.reason, "reason", MAX_REASON_LENGTH);
    return this.execute(input.context, {
      command: "cancel",
      payload: input.payload,
    });
  }

  private async execute(
    context: SchedulingCommandContext,
    envelope: SchedulingCommandEnvelope
  ): Promise<SchedulingCommandSuccess> {
    assertContext(context);
    const payloadHash = computeSchedulingPayloadHash({
      command: envelope.command,
      payload: envelope.payload,
    });
    const result = await this.port.executeAtomicCommand({
      context,
      envelope,
      payloadHash,
    });
    return unwrapCommandResult(result);
  }
}
