import { describe, expect, it } from "vitest";
import {
  isValidIanaTimezone,
  resolveAppointmentProfessional,
  resolveProfessionalPolicy,
  validateAppointmentInterval,
  validateOperatingHours,
  validateServiceDuration,
  validateStatusTransition,
  type OperationHoursMap,
  type ProfessionalCandidate,
} from "./scheduling-policies.js";

const timezone = "America/Sao_Paulo";
const fridayHours: OperationHoursMap = {
  fri: {
    enabled: true,
    start: "08:00",
    end: "18:00",
    break_enabled: true,
    break_start: "12:00",
    break_end: "13:30",
  },
};

describe("scheduling interval policies", () => {
  it("accepts a same-day interval in a valid IANA timezone", () => {
    expect(
      validateAppointmentInterval(
        new Date("2026-08-07T13:00:00.000Z"),
        new Date("2026-08-07T13:30:00.000Z"),
        timezone
      )
    ).toEqual({ valid: true });
  });

  it.each([
    ["invalid date", new Date("invalid"), new Date("2026-08-07T13:30:00Z")],
    [
      "reversed interval",
      new Date("2026-08-07T14:00:00Z"),
      new Date("2026-08-07T13:30:00Z"),
    ],
    [
      "cross-day interval",
      new Date("2026-08-08T02:30:00Z"),
      new Date("2026-08-08T03:30:00Z"),
    ],
  ])("rejects %s", (_case, start, end) => {
    expect(validateAppointmentInterval(start, end, timezone).valid).toBe(false);
  });

  it("rejects an invalid timezone without throwing", () => {
    expect(isValidIanaTimezone("Mars/Olympus")).toBe(false);
    expect(
      validateAppointmentInterval(
        new Date("2026-08-07T13:00:00Z"),
        new Date("2026-08-07T13:30:00Z"),
        "Mars/Olympus"
      ).valid
    ).toBe(false);
  });

  it("requires the exact service duration", () => {
    const start = new Date("2026-08-07T13:00:00Z");
    expect(
      validateServiceDuration(start, new Date("2026-08-07T13:45:00Z"), 45)
    ).toEqual({ valid: true });
    expect(
      validateServiceDuration(start, new Date("2026-08-07T13:30:00Z"), 45).valid
    ).toBe(false);
  });
});

describe("operating-hours policy", () => {
  it("accepts an appointment inside operating hours", () => {
    expect(
      validateOperatingHours(
        new Date("2026-08-07T13:00:00Z"),
        new Date("2026-08-07T13:30:00Z"),
        timezone,
        fridayHours
      )
    ).toEqual({ valid: true });
  });

  it.each([
    ["missing configuration", null],
    ["empty configuration", {}],
    [
      "invalid day configuration",
      { fri: { enabled: true, start: "99:00", end: "18:00" } },
    ],
  ])("fails closed for %s", (_case, hours) => {
    expect(
      validateOperatingHours(
        new Date("2026-08-07T13:00:00Z"),
        new Date("2026-08-07T13:30:00Z"),
        timezone,
        hours as OperationHoursMap | null
      ).valid
    ).toBe(false);
  });

  it("rejects appointments outside the shift or overlapping a break", () => {
    expect(
      validateOperatingHours(
        new Date("2026-08-07T10:00:00Z"),
        new Date("2026-08-07T10:30:00Z"),
        timezone,
        fridayHours
      ).valid
    ).toBe(false);
    expect(
      validateOperatingHours(
        new Date("2026-08-07T15:30:00Z"),
        new Date("2026-08-07T16:00:00Z"),
        timezone,
        fridayHours
      ).valid
    ).toBe(false);
  });
});

describe("appointment status policy", () => {
  it("allows forward transitions and idempotent terminal writes", () => {
    expect(validateStatusTransition("scheduled", "confirmed").valid).toBe(true);
    expect(validateStatusTransition("completed", "completed").valid).toBe(true);
  });

  it("rejects demotion and transitions out of terminal states", () => {
    expect(validateStatusTransition("confirmed", "scheduled").valid).toBe(
      false
    );
    expect(validateStatusTransition("canceled", "confirmed").valid).toBe(false);
  });
});

describe("professional policy", () => {
  const candidates: ProfessionalCandidate[] = [
    {
      id: "owner",
      role: "owner",
      userStatus: "active",
      deleted: false,
    },
    {
      id: "doctor",
      role: "doctor",
      userStatus: "disabled",
      deleted: false,
    },
    {
      id: "secretary",
      role: "secretary",
      userStatus: "active",
      deleted: false,
    },
  ];

  it("auto-assigns the only eligible professional on Essencial", () => {
    const policy = resolveProfessionalPolicy("essencial", candidates);
    expect(resolveAppointmentProfessional(null, policy, candidates)).toEqual({
      valid: true,
      professionalId: "owner",
    });
  });

  it("requires explicit selection on a multi-professional plan", () => {
    const policy = resolveProfessionalPolicy("professional", candidates);
    expect(resolveAppointmentProfessional(null, policy, candidates)).toEqual(
      expect.objectContaining({ valid: false, statusCode: 422 })
    );
  });

  it.each(["doctor", "secretary", "unknown"])(
    "rejects ineligible member %s",
    professionalId => {
      const policy = resolveProfessionalPolicy("professional", candidates);
      expect(
        resolveAppointmentProfessional(professionalId, policy, candidates).valid
      ).toBe(false);
    }
  );
});
