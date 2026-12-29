import { z } from "zod";

const MAX_ID_LENGTH = 128;
const MAX_NOTES_LENGTH = 4_000;
const MAX_REASON_LENGTH = 500;

const boundedId = z
  .string()
  .min(1, "O identificador não pode ficar vazio.")
  .max(
    MAX_ID_LENGTH,
    `O identificador deve ter no máximo ${MAX_ID_LENGTH} caracteres.`
  )
  .refine(
    value => value === value.trim(),
    "O identificador não pode conter espaços nas extremidades."
  );

const isoTimestamp = z.iso.datetime({ offset: true });
const optionalBoundedId = boundedId.nullish();
const appointmentType = z.enum(["in_person", "online"]);
const optionalNotes = z
  .string()
  .max(
    MAX_NOTES_LENGTH,
    `As observações devem ter no máximo ${MAX_NOTES_LENGTH} caracteres.`
  )
  .nullish();
const optionalReason = z
  .string()
  .max(
    MAX_REASON_LENGTH,
    `O motivo deve ter no máximo ${MAX_REASON_LENGTH} caracteres.`
  )
  .nullish();

export const CheckAvailabilityArgsSchema = z
  .object({
    professionalId: optionalBoundedId,
    serviceId: boundedId,
    startsAt: isoTimestamp,
    endsAt: isoTimestamp,
  })
  .strict();

export const ScheduleAppointmentArgsSchema = z
  .object({
    patientId: boundedId,
    professionalId: optionalBoundedId,
    serviceId: boundedId,
    startsAt: isoTimestamp,
    endsAt: isoTimestamp,
    type: appointmentType,
    notes: optionalNotes,
  })
  .strict();

export const ConfirmAppointmentArgsSchema = z
  .object({ appointmentId: boundedId })
  .strict();

export const RescheduleAppointmentArgsSchema = z
  .object({
    appointmentId: boundedId,
    professionalId: optionalBoundedId,
    startsAt: isoTimestamp,
    endsAt: isoTimestamp,
    notes: optionalNotes,
  })
  .strict();

export const CancelAppointmentArgsSchema = z
  .object({
    appointmentId: boundedId,
    reason: optionalReason,
  })
  .strict();
