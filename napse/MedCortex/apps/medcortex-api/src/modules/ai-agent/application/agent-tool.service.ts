import { createHash } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { AuditService } from "../../audit/audit.service.js";
import type { AuditEventInput, AuditOutcome } from "../../audit/audit.types.js";
import type {
  AvailabilityResult,
  SchedulingCommandContext,
  SchedulingCommandSuccess,
} from "../../clinic-operations/application/scheduling.port.js";
import {
  SchedulingUseCases,
  SchedulingValidationError,
} from "../../clinic-operations/application/scheduling.use-cases.js";
import {
  CancelAppointmentArgsSchema,
  CheckAvailabilityArgsSchema,
  ConfirmAppointmentArgsSchema,
  RescheduleAppointmentArgsSchema,
  ScheduleAppointmentArgsSchema,
} from "./agent-tool.schemas.js";
import {
  AgentToolConfirmationRequiredError,
  isMutationToolName,
  prepareConfirmationChallenge,
  validateConfirmation,
  type ConfirmationChallenge,
  type MutationConfirmation,
  type MutationToolName,
} from "./agent-confirmation.js";
import {
  AGENT_TOOL_NAMES,
  type AgentToolDefinition,
  type AgentToolName,
  type AgentToolResult,
  type AgentTrustedContext,
  type SerializableAvailabilityResult,
  type SerializableCommandResult,
} from "./agent-tool.types.js";

export const AGENT_TOOL_SERVICE = Symbol("AGENT_TOOL_SERVICE");

export class AgentToolValidationError extends Error {
  readonly code = "AGENT_TOOL_VALIDATION_ERROR" as const;

  constructor(readonly details: readonly string[]) {
    super("Os argumentos da ferramenta do agente são inválidos.");
    this.name = "AgentToolValidationError";
  }
}

export class AgentToolUnknownError extends Error {
  readonly code = "AGENT_TOOL_UNKNOWN" as const;

  constructor(readonly toolName: string) {
    super("A ferramenta solicitada não é autorizada.");
    this.name = "AgentToolUnknownError";
  }
}

export class AgentToolContextError extends Error {
  readonly code = "AGENT_TOOL_CONTEXT_ERROR" as const;

  constructor(readonly field: string) {
    super("O contexto confiável da ferramenta é inválido.");
    this.name = "AgentToolContextError";
  }
}

function serializeAvailability(
  result: AvailabilityResult
): SerializableAvailabilityResult {
  return {
    available: result.available,
    professionalId: result.professionalId,
    reasons: [...result.reasons],
    conflicts: result.conflicts.map(conflict => ({
      appointmentId: conflict.appointmentId,
      startsAt: conflict.startsAt.toISOString(),
      endsAt: conflict.endsAt.toISOString(),
    })),
  };
}

function serializeCommandResult(
  result: SchedulingCommandSuccess
): SerializableCommandResult {
  return {
    outcome: result.outcome,
    appointment: {
      id: result.appointment.id,
      clinicId: result.appointment.clinicId,
      patientId: result.appointment.patientId,
      professionalId: result.appointment.professionalId,
      serviceId: result.appointment.serviceId,
      startsAt: result.appointment.startsAt.toISOString(),
      endsAt: result.appointment.endsAt?.toISOString() ?? null,
      status: result.appointment.status,
      type: result.appointment.type,
    },
  };
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

const TOOL_DEFINITIONS: readonly AgentToolDefinition[] = deepFreeze([
  {
    name: "check_availability",
    description:
      "Consulta a disponibilidade de um serviço e profissional em um intervalo.",
    inputSchema: z.toJSONSchema(CheckAvailabilityArgsSchema),
  },
  {
    name: "schedule_appointment",
    description: "Agenda uma consulta para um paciente.",
    inputSchema: z.toJSONSchema(ScheduleAppointmentArgsSchema),
  },
  {
    name: "confirm_appointment",
    description: "Confirma uma consulta existente.",
    inputSchema: z.toJSONSchema(ConfirmAppointmentArgsSchema),
  },
  {
    name: "reschedule_appointment",
    description: "Remarca uma consulta para outro intervalo.",
    inputSchema: z.toJSONSchema(RescheduleAppointmentArgsSchema),
  },
  {
    name: "cancel_appointment",
    description: "Cancela uma consulta existente.",
    inputSchema: z.toJSONSchema(CancelAppointmentArgsSchema),
  },
]);

const AGENT_CHANNELS = new Set(["whatsapp", "chat"]);
const MAX_CONTEXT_ID_LENGTH = 128;
const MAX_IDEMPOTENCY_KEY_LENGTH = 256;
const MAX_REQUEST_ID_LENGTH = 200;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertTrustedIdentifier(
  value: unknown,
  field: "clinicId" | "actorId"
): asserts value is string {
  if (
    typeof value !== "string" ||
    !value ||
    value !== value.trim() ||
    value.length > MAX_CONTEXT_ID_LENGTH ||
    (field === "clinicId" && !UUID_PATTERN.test(value))
  ) {
    throw new AgentToolContextError(field);
  }
}

function validateTrustedContext(context: AgentTrustedContext) {
  if (!context || typeof context !== "object") {
    throw new AgentToolContextError("context");
  }
  assertTrustedIdentifier(context.clinicId, "clinicId");
  assertTrustedIdentifier(context.actorId, "actorId");
  if (!AGENT_CHANNELS.has(context.channel)) {
    throw new AgentToolContextError("channel");
  }
  if (
    typeof context.requestId !== "string" ||
    !context.requestId ||
    context.requestId !== context.requestId.trim() ||
    context.requestId.length > MAX_REQUEST_ID_LENGTH
  ) {
    throw new AgentToolContextError("requestId");
  }
}

function buildCommandContext(
  context: AgentTrustedContext
): SchedulingCommandContext {
  validateTrustedContext(context);
  if (
    typeof context.idempotencyKey !== "string" ||
    !context.idempotencyKey ||
    context.idempotencyKey !== context.idempotencyKey.trim() ||
    context.idempotencyKey.length > MAX_IDEMPOTENCY_KEY_LENGTH
  ) {
    throw new AgentToolContextError("idempotencyKey");
  }
  return {
    clinicId: context.clinicId,
    actor: { type: "agent", id: context.actorId },
    channel: context.channel,
    idempotencyKey: context.idempotencyKey,
  };
}

const AUTHORIZED_ARGUMENT_FIELDS = new Set([
  "appointmentId",
  "patientId",
  "professionalId",
  "serviceId",
  "startsAt",
  "endsAt",
  "type",
  "notes",
  "reason",
]);
const REFERENCE_ARGUMENT_FIELDS = [
  "appointmentId",
  "serviceId",
  "professionalId",
] as const;

function isAuditableScope(context: AgentTrustedContext) {
  try {
    validateTrustedContext(context);
    return true;
  } catch {
    return false;
  }
}

function boundedReference(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    !value ||
    value !== value.trim() ||
    value.length > MAX_CONTEXT_ID_LENGTH
  ) {
    return undefined;
  }
  return value;
}

function buildArgumentSummary(rawArguments: unknown) {
  if (
    rawArguments === null ||
    typeof rawArguments !== "object" ||
    Array.isArray(rawArguments)
  ) {
    return { fields: [] };
  }

  const args = rawArguments as Record<string, unknown>;
  const fields = [...AUTHORIZED_ARGUMENT_FIELDS]
    .filter(field => Object.prototype.hasOwnProperty.call(args, field))
    .sort();
  const references: Record<string, string> = {};
  for (const field of REFERENCE_ARGUMENT_FIELDS) {
    const reference = boundedReference(args[field]);
    if (reference) references[field] = reference;
  }

  return {
    fields,
    ...(Object.keys(references).length > 0 ? { references } : {}),
    ...(args.type === "in_person" || args.type === "online"
      ? { appointmentType: args.type }
      : {}),
    hasPatient: boundedReference(args.patientId) !== undefined,
    hasProfessional: boundedReference(args.professionalId) !== undefined,
    hasNotes: args.notes !== undefined && args.notes !== null,
    hasReason: args.reason !== undefined && args.reason !== null,
  };
}

function buildSuccessSummary(result: AgentToolResult) {
  if ("available" in result) {
    return {
      available: result.available,
      reasons: [...result.reasons],
      conflictCount: result.conflicts.length,
    };
  }
  return {
    commandOutcome: result.outcome,
    appointmentId: result.appointment.id,
    appointmentStatus: result.appointment.status,
  };
}

function stableErrorCode(error: unknown) {
  if (error && typeof error === "object") {
    const candidate =
      "code" in error && typeof error.code === "string"
        ? error.code
        : "name" in error && typeof error.name === "string"
          ? error.name
          : "";
    if (/^[A-Za-z][A-Za-z0-9_]{0,99}$/.test(candidate)) return candidate;
  }
  return "UNKNOWN_ERROR";
}

function classifyAuditOutcome(error: unknown): AuditOutcome {
  if (
    error instanceof AgentToolValidationError ||
    error instanceof AgentToolUnknownError ||
    error instanceof AgentToolContextError ||
    error instanceof AgentToolConfirmationRequiredError ||
    error instanceof SchedulingValidationError
  ) {
    return "denied";
  }
  return "failure";
}

function auditIdempotencyKey(
  context: AgentTrustedContext,
  toolName: string,
  outcome: AuditOutcome,
  commandKey: string
) {
  const canonicalScope = JSON.stringify([
    context.clinicId,
    context.actorId,
    context.channel,
    context.requestId,
    toolName,
    commandKey,
    outcome,
  ]);
  return `agent-tool:${createHash("sha256")
    .update(canonicalScope)
    .digest("hex")}`;
}

@Injectable()
export class AgentToolService {
  constructor(
    private readonly scheduling: SchedulingUseCases,
    private readonly audit: AuditService
  ) {}

  getDefinitions(): readonly AgentToolDefinition[] {
    return TOOL_DEFINITIONS;
  }

  prepareConfirmation(
    toolName: string,
    rawArguments: unknown
  ): ConfirmationChallenge {
    if (!isMutationToolName(toolName)) {
      throw new AgentToolUnknownError(toolName);
    }
    return prepareConfirmationChallenge(
      toolName,
      this.parseMutationArguments(toolName, rawArguments)
    );
  }

  async invoke(
    toolName: string,
    rawArguments: unknown,
    trustedContext: AgentTrustedContext,
    confirmation?: MutationConfirmation
  ): Promise<AgentToolResult> {
    if (!AGENT_TOOL_NAMES.includes(toolName as AgentToolName)) {
      const error = new AgentToolUnknownError(toolName);
      if (isAuditableScope(trustedContext)) {
        await this.recordAudit(
          "unknown",
          rawArguments,
          trustedContext,
          "denied",
          undefined,
          error
        );
      }
      throw error;
    }

    const authorizedToolName = toolName as AgentToolName;
    let result: AgentToolResult;
    try {
      switch (authorizedToolName) {
        case "check_availability":
          result = await this.checkAvailability(rawArguments, trustedContext);
          break;
        case "schedule_appointment":
          result = await this.scheduleAppointment(
            rawArguments,
            trustedContext,
            confirmation
          );
          break;
        case "confirm_appointment":
          result = await this.confirmAppointment(
            rawArguments,
            trustedContext,
            confirmation
          );
          break;
        case "reschedule_appointment":
          result = await this.rescheduleAppointment(
            rawArguments,
            trustedContext,
            confirmation
          );
          break;
        case "cancel_appointment":
          result = await this.cancelAppointment(
            rawArguments,
            trustedContext,
            confirmation
          );
          break;
      }
    } catch (error) {
      if (isAuditableScope(trustedContext)) {
        await this.recordAudit(
          authorizedToolName,
          rawArguments,
          trustedContext,
          classifyAuditOutcome(error),
          undefined,
          error
        );
      }
      throw error;
    }

    await this.recordAudit(
      authorizedToolName,
      rawArguments,
      trustedContext,
      "success",
      result,
      undefined,
      isMutationToolName(authorizedToolName) ? confirmation : undefined
    );
    return result;
  }

  private async checkAvailability(
    rawArguments: unknown,
    context: AgentTrustedContext
  ) {
    validateTrustedContext(context);
    const args = this.parse(CheckAvailabilityArgsSchema, rawArguments);
    const result = await this.scheduling.checkAvailability({
      clinicId: context.clinicId,
      professionalId: args.professionalId ?? null,
      serviceId: args.serviceId,
      startsAt: new Date(args.startsAt),
      endsAt: new Date(args.endsAt),
    });
    return serializeAvailability(result);
  }

  private async scheduleAppointment(
    rawArguments: unknown,
    context: AgentTrustedContext,
    confirmation?: MutationConfirmation
  ) {
    const commandContext = buildCommandContext(context);
    const args = this.parse(ScheduleAppointmentArgsSchema, rawArguments);
    this.requireConfirmation("schedule_appointment", args, confirmation);
    const result = await this.scheduling.schedule({
      context: commandContext,
      payload: {
        patientId: args.patientId,
        professionalId: args.professionalId ?? null,
        serviceId: args.serviceId,
        startsAt: new Date(args.startsAt),
        endsAt: new Date(args.endsAt),
        type: args.type,
        notes: args.notes ?? null,
      },
    });
    return serializeCommandResult(result);
  }

  private async confirmAppointment(
    rawArguments: unknown,
    context: AgentTrustedContext,
    confirmation?: MutationConfirmation
  ) {
    const commandContext = buildCommandContext(context);
    const args = this.parse(ConfirmAppointmentArgsSchema, rawArguments);
    this.requireConfirmation("confirm_appointment", args, confirmation);
    return serializeCommandResult(
      await this.scheduling.confirm({
        context: commandContext,
        payload: { appointmentId: args.appointmentId },
      })
    );
  }

  private async rescheduleAppointment(
    rawArguments: unknown,
    context: AgentTrustedContext,
    confirmation?: MutationConfirmation
  ) {
    const commandContext = buildCommandContext(context);
    const args = this.parse(RescheduleAppointmentArgsSchema, rawArguments);
    this.requireConfirmation("reschedule_appointment", args, confirmation);
    const result = await this.scheduling.reschedule({
      context: commandContext,
      payload: {
        appointmentId: args.appointmentId,
        startsAt: new Date(args.startsAt),
        endsAt: new Date(args.endsAt),
        ...(args.professionalId !== undefined
          ? { professionalId: args.professionalId }
          : {}),
        ...(args.notes !== undefined ? { notes: args.notes } : {}),
      },
    });
    return serializeCommandResult(result);
  }

  private async cancelAppointment(
    rawArguments: unknown,
    context: AgentTrustedContext,
    confirmation?: MutationConfirmation
  ) {
    const commandContext = buildCommandContext(context);
    const args = this.parse(CancelAppointmentArgsSchema, rawArguments);
    this.requireConfirmation("cancel_appointment", args, confirmation);
    return serializeCommandResult(
      await this.scheduling.cancel({
        context: commandContext,
        payload: {
          appointmentId: args.appointmentId,
          reason: args.reason ?? null,
        },
      })
    );
  }

  private parse<T>(schema: z.ZodType<T>, rawArguments: unknown): T {
    const result = schema.safeParse(rawArguments);
    if (!result.success) {
      throw new AgentToolValidationError(
        result.error.issues.map(issue => issue.message)
      );
    }
    return result.data;
  }

  private parseMutationArguments(
    toolName: MutationToolName,
    rawArguments: unknown
  ): Record<string, unknown> {
    switch (toolName) {
      case "schedule_appointment":
        return this.parse(ScheduleAppointmentArgsSchema, rawArguments);
      case "confirm_appointment":
        return this.parse(ConfirmAppointmentArgsSchema, rawArguments);
      case "reschedule_appointment":
        return this.parse(RescheduleAppointmentArgsSchema, rawArguments);
      case "cancel_appointment":
        return this.parse(CancelAppointmentArgsSchema, rawArguments);
    }
  }

  private requireConfirmation(
    toolName: MutationToolName,
    parsedArguments: Record<string, unknown>,
    confirmation: MutationConfirmation | undefined
  ) {
    validateConfirmation(
      confirmation,
      prepareConfirmationChallenge(toolName, parsedArguments),
      new Date()
    );
  }

  private async recordAudit(
    toolName: AgentToolName | "unknown",
    rawArguments: unknown,
    context: AgentTrustedContext,
    outcome: AuditOutcome,
    result?: AgentToolResult,
    error?: unknown,
    confirmation?: MutationConfirmation
  ) {
    const commandKey =
      typeof context.idempotencyKey === "string" &&
      context.idempotencyKey.length > 0 &&
      context.idempotencyKey === context.idempotencyKey.trim() &&
      context.idempotencyKey.length <= MAX_IDEMPOTENCY_KEY_LENGTH
        ? context.idempotencyKey
        : "";
    const appointment =
      result && "appointment" in result ? result.appointment : undefined;
    const metadata: Record<string, unknown> = {
      channel: context.channel,
      intent: toolName,
      arguments: buildArgumentSummary(rawArguments),
      result: result
        ? buildSuccessSummary(result)
        : { errorCode: stableErrorCode(error) },
    };
    if (commandKey) {
      metadata.commandIdempotencyKey = commandKey;
    }
    if (confirmation) {
      metadata.confirmationId = confirmation.confirmationId;
      metadata.confirmedBy = confirmation.confirmedBy;
    }

    const event: AuditEventInput = {
      domain: "agent",
      action: `agent.tool.${toolName}`,
      outcome,
      actorType: "agent",
      actorId: context.actorId,
      clinicId: context.clinicId,
      requestId: context.requestId,
      targetType: appointment ? "appointment" : undefined,
      targetId: appointment?.id,
      idempotencyKey: auditIdempotencyKey(
        context,
        toolName,
        outcome,
        commandKey
      ),
      metadata,
    };
    await this.audit.record(event);
  }
}
