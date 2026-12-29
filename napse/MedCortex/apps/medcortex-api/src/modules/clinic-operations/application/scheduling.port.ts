import type { AppointmentStatus } from "../domain/scheduling-policies.js";

export const SCHEDULING_PORT = Symbol("SCHEDULING_PORT");

export type SchedulingActorType = "user" | "agent" | "system";

export interface SchedulingActor {
  readonly type: SchedulingActorType;
  readonly id: string;
}

export type SchedulingChannel =
  | "dashboard"
  | "agenda"
  | "chat"
  | "whatsapp"
  | "api";

export interface SchedulingCommandContext {
  readonly clinicId: string;
  readonly actor: SchedulingActor;
  readonly channel: SchedulingChannel;
  readonly idempotencyKey: string;
}

export interface AvailabilityQuery {
  readonly clinicId: string;
  readonly professionalId?: string | null;
  readonly serviceId: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
}

export type AvailabilityReason =
  | "outside_operating_hours"
  | "service_unavailable"
  | "professional_unavailable"
  | "overlap";

export interface AvailabilityConflict {
  readonly appointmentId: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
}

export interface AvailabilityResult {
  readonly available: boolean;
  readonly professionalId: string | null;
  readonly reasons: readonly AvailabilityReason[];
  readonly conflicts: readonly AvailabilityConflict[];
}

export interface SchedulePayload {
  readonly patientId: string;
  readonly professionalId?: string | null;
  readonly serviceId: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly type: string;
  readonly notes?: string | null;
}

export interface ConfirmPayload {
  readonly appointmentId: string;
}

export interface ReschedulePayload {
  readonly appointmentId: string;
  readonly professionalId?: string | null;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly notes?: string | null;
}

export interface CancelPayload {
  readonly appointmentId: string;
  readonly reason?: string | null;
}

export type SchedulingCommandEnvelope =
  | { readonly command: "schedule"; readonly payload: SchedulePayload }
  | { readonly command: "confirm"; readonly payload: ConfirmPayload }
  | { readonly command: "reschedule"; readonly payload: ReschedulePayload }
  | { readonly command: "cancel"; readonly payload: CancelPayload };

export type SchedulingCommandName = SchedulingCommandEnvelope["command"];

export interface AppointmentSnapshot {
  readonly id: string;
  readonly clinicId: string;
  readonly patientId: string | null;
  readonly professionalId: string | null;
  readonly serviceId: string | null;
  readonly startsAt: Date;
  readonly endsAt: Date | null;
  readonly status: AppointmentStatus;
  readonly type: string | null;
}

export interface SchedulingCommandSuccess {
  readonly outcome: "executed" | "replayed";
  readonly appointment: AppointmentSnapshot;
}

export interface SchedulingCommandConflict {
  readonly outcome: "conflict";
  readonly existingCommand: SchedulingCommandName;
}

export type IdempotentSchedulingCommandResult =
  | SchedulingCommandSuccess
  | SchedulingCommandConflict;

export interface AtomicSchedulingCommand {
  readonly context: SchedulingCommandContext;
  readonly envelope: SchedulingCommandEnvelope;
  readonly payloadHash: string;
}

/**
 * The adapter owns the atomic transaction. It must load persisted state,
 * enforce scheduling policies, claim idempotency and mutate the appointment
 * in the same transaction.
 */
export interface SchedulingPort {
  checkAvailability(query: AvailabilityQuery): Promise<AvailabilityResult>;

  executeAtomicCommand(
    command: AtomicSchedulingCommand
  ): Promise<IdempotentSchedulingCommandResult>;
}
