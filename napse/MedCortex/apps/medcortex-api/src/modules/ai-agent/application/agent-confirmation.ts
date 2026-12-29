import { createHash } from "node:crypto";
import { z } from "zod";

export const MUTATION_TOOL_NAMES = [
  "schedule_appointment",
  "confirm_appointment",
  "reschedule_appointment",
  "cancel_appointment",
] as const;

export type MutationToolName = (typeof MUTATION_TOOL_NAMES)[number];
export type ConfirmedBy = "patient" | "user";

export interface ConfirmationSafeSummary {
  readonly fields: readonly string[];
  readonly references: Readonly<Record<string, string>>;
  readonly appointmentType?: "in_person" | "online";
  readonly hasPatient: boolean;
  readonly hasProfessional: boolean;
  readonly hasNotes: boolean;
  readonly hasReason: boolean;
}

export interface ConfirmationChallenge {
  readonly toolName: MutationToolName;
  readonly argumentsHash: string;
  readonly summary: ConfirmationSafeSummary;
}

export interface MutationConfirmation {
  readonly confirmationId: string;
  readonly toolName: MutationToolName;
  readonly argumentsHash: string;
  readonly confirmedBy: ConfirmedBy;
  readonly confirmedAt: string;
  readonly expiresAt: string;
}

export class AgentToolConfirmationRequiredError extends Error {
  readonly code = "AGENT_TOOL_CONFIRMATION_REQUIRED" as const;

  constructor(readonly challenge: ConfirmationChallenge) {
    super("A execução desta ferramenta requer confirmação humana.");
    this.name = "AgentToolConfirmationRequiredError";
  }
}

const MAX_CONFIRMATION_ID_LENGTH = 128;
const MAX_REFERENCE_LENGTH = 128;
const MAX_CONFIRMATION_WINDOW_MS = 15 * 60_000;
const MUTATION_TOOL_SET: ReadonlySet<string> = new Set(MUTATION_TOOL_NAMES);
const AUTHORIZED_ARGUMENT_FIELDS = [
  "appointmentId",
  "patientId",
  "professionalId",
  "serviceId",
  "startsAt",
  "endsAt",
  "type",
  "notes",
  "reason",
] as const;
const REFERENCE_ARGUMENT_FIELDS = [
  "appointmentId",
  "serviceId",
  "professionalId",
] as const;

const confirmationSchema = z
  .object({
    confirmationId: z
      .string()
      .min(1)
      .max(MAX_CONFIRMATION_ID_LENGTH)
      .refine(value => value === value.trim()),
    toolName: z.enum(MUTATION_TOOL_NAMES),
    argumentsHash: z.string().regex(/^[0-9a-f]{64}$/),
    confirmedBy: z.enum(["patient", "user"]),
    confirmedAt: z.iso.datetime({ offset: true }),
    expiresAt: z.iso.datetime({ offset: true }),
  })
  .strict();

type CanonicalValue =
  | string
  | number
  | boolean
  | null
  | CanonicalValue[]
  | { [key: string]: CanonicalValue };

function canonicalize(
  value: unknown,
  visited: WeakSet<object>
): CanonicalValue | undefined {
  if (value === undefined) return undefined;
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("Os argumentos de confirmação são inválidos.");
    }
    return value;
  }
  if (typeof value !== "object") {
    throw new Error("Os argumentos de confirmação são inválidos.");
  }
  if (visited.has(value)) {
    throw new Error("Os argumentos de confirmação são inválidos.");
  }

  visited.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map(item => canonicalize(item, visited) ?? null);
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error("Os argumentos de confirmação são inválidos.");
    }
    const result: Record<string, CanonicalValue> = {};
    for (const key of Object.keys(value).sort()) {
      const item = canonicalize(
        (value as Record<string, unknown>)[key],
        visited
      );
      if (item !== undefined) result[key] = item;
    }
    return result;
  } finally {
    visited.delete(value);
  }
}

function boundedReference(value: unknown) {
  if (
    typeof value !== "string" ||
    !value ||
    value !== value.trim() ||
    value.length > MAX_REFERENCE_LENGTH
  ) {
    return undefined;
  }
  return value;
}

function safeSummary(
  parsedArguments: Record<string, unknown>
): ConfirmationSafeSummary {
  const fields = AUTHORIZED_ARGUMENT_FIELDS.filter(field =>
    Object.prototype.hasOwnProperty.call(parsedArguments, field)
  ).sort();
  const references: Record<string, string> = {};
  for (const field of REFERENCE_ARGUMENT_FIELDS) {
    const reference = boundedReference(parsedArguments[field]);
    if (reference) references[field] = reference;
  }

  return {
    fields,
    references,
    ...(parsedArguments.type === "in_person" ||
    parsedArguments.type === "online"
      ? { appointmentType: parsedArguments.type }
      : {}),
    hasPatient: boundedReference(parsedArguments.patientId) !== undefined,
    hasProfessional:
      boundedReference(parsedArguments.professionalId) !== undefined,
    hasNotes:
      parsedArguments.notes !== undefined && parsedArguments.notes !== null,
    hasReason:
      parsedArguments.reason !== undefined && parsedArguments.reason !== null,
  };
}

export function isMutationToolName(
  toolName: string
): toolName is MutationToolName {
  return MUTATION_TOOL_SET.has(toolName);
}

export function prepareConfirmationChallenge(
  toolName: MutationToolName,
  parsedArguments: Record<string, unknown>
): ConfirmationChallenge {
  const canonical = canonicalize(
    { toolName, arguments: parsedArguments },
    new WeakSet()
  );
  const argumentsHash = createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex");
  return {
    toolName,
    argumentsHash,
    summary: safeSummary(parsedArguments),
  };
}

export function validateConfirmation(
  confirmation: unknown,
  challenge: ConfirmationChallenge,
  now: Date
): MutationConfirmation {
  const parsed = confirmationSchema.safeParse(confirmation);
  if (!parsed.success || !Number.isFinite(now.getTime())) {
    throw new AgentToolConfirmationRequiredError(challenge);
  }

  const confirmedAt = new Date(parsed.data.confirmedAt);
  const expiresAt = new Date(parsed.data.expiresAt);
  const confirmedAtMs = confirmedAt.getTime();
  const expiresAtMs = expiresAt.getTime();
  const nowMs = now.getTime();
  if (
    parsed.data.toolName !== challenge.toolName ||
    parsed.data.argumentsHash !== challenge.argumentsHash ||
    confirmedAtMs > nowMs ||
    expiresAtMs <= confirmedAtMs ||
    expiresAtMs - confirmedAtMs > MAX_CONFIRMATION_WINDOW_MS ||
    nowMs >= expiresAtMs
  ) {
    throw new AgentToolConfirmationRequiredError(challenge);
  }
  return parsed.data;
}
