import type {
  AvailabilityReason,
  SchedulingChannel,
} from "../../clinic-operations/application/scheduling.port.js";
import type { AppointmentStatus } from "../../clinic-operations/domain/scheduling-policies.js";

export const AGENT_TOOL_NAMES = [
  "check_availability",
  "schedule_appointment",
  "confirm_appointment",
  "reschedule_appointment",
  "cancel_appointment",
] as const;

export type AgentToolName = (typeof AGENT_TOOL_NAMES)[number];
export type AgentChannel = Extract<SchedulingChannel, "whatsapp" | "chat">;

export interface AgentTrustedContext {
  readonly clinicId: string;
  readonly actorId: string;
  readonly channel: AgentChannel;
  readonly requestId: string;
  readonly idempotencyKey?: string;
}

export interface AgentToolDefinition {
  readonly name: AgentToolName;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
}

export interface SerializableAvailabilityResult {
  readonly available: boolean;
  readonly professionalId: string | null;
  readonly reasons: readonly AvailabilityReason[];
  readonly conflicts: readonly {
    appointmentId: string;
    startsAt: string;
    endsAt: string;
  }[];
}

export interface SerializableAppointmentSnapshot {
  readonly id: string;
  readonly clinicId: string;
  readonly patientId: string | null;
  readonly professionalId: string | null;
  readonly serviceId: string | null;
  readonly startsAt: string;
  readonly endsAt: string | null;
  readonly status: AppointmentStatus;
  readonly type: string | null;
}

export interface SerializableCommandResult {
  readonly outcome: "executed" | "replayed";
  readonly appointment: SerializableAppointmentSnapshot;
}

export type AgentToolResult =
  | SerializableAvailabilityResult
  | SerializableCommandResult;
