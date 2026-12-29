import { describe, expect, it, vi } from "vitest";
import { HttpError } from "../../../errors.js";
import { PostgresClinicOperationsAdapter } from "./postgres-clinic-operations.adapter.js";

function transactionalAdapter(query: ReturnType<typeof vi.fn>) {
  const client = { query };
  const db = {
    transaction: vi.fn(
      async (operation: (value: typeof client) => Promise<unknown>) =>
        operation(client)
    ),
  };

  return {
    adapter: new PostgresClinicOperationsAdapter(db as never),
    db,
  };
}

describe("PostgresClinicOperationsAdapter service lifecycle", () => {
  it("soft deletes a service and reports preserved appointment links", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: "service-a" }] })
      .mockResolvedValueOnce({ rows: [{ count: 3 }] })
      .mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.deleteService("clinic-a", "service-a")
    ).resolves.toEqual({ linkedAppointments: 3 });

    expect(query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("update services set deleted_at=now()"),
      ["service-a", "clinic-a"]
    );
  });

  it("does not report success for an unknown service", async () => {
    const query = vi.fn().mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.deleteService("clinic-a", "missing-service")
    ).rejects.toEqual(
      expect.objectContaining<HttpError>({
        statusCode: 404,
      })
    );
    expect(query).toHaveBeenCalledOnce();
  });

  it("uses the active service as the canonical appointment link and snapshot", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            timezone: "America/Sao_Paulo",
            operation_hours: {
              fri: { enabled: true, start: "08:00", end: "18:00" },
            },
            desired_plan: "essencial",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            name: "Consulta oficial",
            duration_minutes: 30,
            mode: "in_person",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "professional-a",
            role: "owner",
            user_status: "active",
            deleted: false,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "appointment-a",
            service_id: "service-a",
            professional_member_id: "professional-a",
          },
        ],
      });
    const { adapter } = transactionalAdapter(query);

    await adapter.createAppointment("clinic-a", {
      patient_id: "patient-a",
      patient_name: "Ana",
      service_id: "service-a",
      service_name: "Nome adulterado",
      starts_at: "2026-08-07T13:00:00.000Z",
      ends_at: "2026-08-07T13:30:00.000Z",
      status: "scheduled",
    });

    expect(query).toHaveBeenNthCalledWith(
      7,
      expect.stringContaining("insert into appointments"),
      [
        "clinic-a",
        "patient-a",
        "Ana",
        "service-a",
        "Consulta oficial",
        null,
        "2026-08-07T13:00:00.000Z",
        "2026-08-07T13:30:00.000Z",
        "scheduled",
        "in_person",
        "professional-a",
      ]
    );
    expect(query).toHaveBeenNthCalledWith(
      5,
      expect.stringContaining("pg_advisory_xact_lock"),
      ["clinic-a", "professional-a"]
    );
  });

  it("rejects appointments linked to an inactive service", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            timezone: "America/Sao_Paulo",
            operation_hours: {
              fri: { enabled: true, start: "08:00", end: "18:00" },
            },
            desired_plan: "essencial",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.createAppointment("clinic-a", {
        service_id: "inactive-service",
        starts_at: "2026-08-07T13:00:00.000Z",
        ends_at: "2026-08-07T13:30:00.000Z",
      })
    ).rejects.toEqual(
      expect.objectContaining<HttpError>({
        statusCode: 409,
      })
    );
    expect(query).toHaveBeenCalledTimes(2);
  });
});

describe("PostgresClinicOperationsAdapter scheduling invariants", () => {
  const activeAppointment = {
    id: "appointment-a",
    clinic_id: "clinic-a",
    starts_at: "2026-08-07T13:00:00.000Z",
    ends_at: "2026-08-07T13:30:00.000Z",
    status: "scheduled",
    service_id: null,
    appointment_type: null,
    professional_member_id: "professional-a",
  };

  const schedulingClinic = {
    timezone: "America/Sao_Paulo",
    operation_hours: {
      fri: { enabled: true, start: "08:00", end: "18:00" },
    },
    desired_plan: "professional",
  };

  it("requires an explicit professional on a multi-professional plan", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [schedulingClinic] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "professional-a",
            role: "doctor",
            user_status: "active",
            deleted: false,
          },
          {
            id: "professional-b",
            role: "doctor",
            user_status: "active",
            deleted: false,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ plan_key: "professional" }] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.createAppointment("clinic-a", {
        starts_at: "2026-08-07T13:00:00.000Z",
        ends_at: "2026-08-07T13:30:00.000Z",
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(query).toHaveBeenCalledTimes(3);
  });

  it("rejects overlap after acquiring the professional schedule lock", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [schedulingClinic] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "professional-a",
            role: "doctor",
            user_status: "active",
            deleted: false,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ plan_key: "professional" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: "appointment-existing" }] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.createAppointment("clinic-a", {
        professional_member_id: "professional-a",
        starts_at: "2026-08-07T13:00:00.000Z",
        ends_at: "2026-08-07T13:30:00.000Z",
      })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(String(query.mock.calls[3][0])).toContain("pg_advisory_xact_lock");
    expect(String(query.mock.calls[4][0])).toContain(
      "from appointments appointment"
    );
  });

  it("returns terminal same-status retries without writing", async () => {
    const query = vi.fn().mockResolvedValueOnce({
      rows: [{ ...activeAppointment, status: "completed" }],
    });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.updateAppointment("clinic-a", "appointment-a", {
        status: "completed",
      })
    ).resolves.toMatchObject({ status: "completed" });
    expect(query).toHaveBeenCalledOnce();
  });

  it("rejects changes to terminal appointments", async () => {
    const query = vi.fn().mockResolvedValueOnce({
      rows: [{ ...activeAppointment, status: "canceled" }],
    });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.updateAppointment("clinic-a", "appointment-a", {
        notes: "late edit",
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(query).toHaveBeenCalledOnce();
  });

  it("does not allow clearing a persisted professional when rescheduling", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [activeAppointment] })
      .mockResolvedValueOnce({ rows: [schedulingClinic] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.updateAppointment("clinic-a", "appointment-a", {
        starts_at: "2026-08-07T14:00:00.000Z",
        ends_at: "2026-08-07T14:30:00.000Z",
        professional_member_id: null,
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("rejects rescheduling when the assigned professional was disabled", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [activeAppointment] })
      .mockResolvedValueOnce({ rows: [schedulingClinic] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "professional-a",
            role: "doctor",
            user_status: "disabled",
            deleted: false,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ plan_key: "professional" }] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.updateAppointment("clinic-a", "appointment-a", {
        starts_at: "2026-08-07T14:00:00.000Z",
        ends_at: "2026-08-07T14:30:00.000Z",
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(query).toHaveBeenCalledTimes(4);
  });
});

describe("PostgresClinicOperationsAdapter onboarding state", () => {
  it("creates a clinic at the canonical version and location step", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: "clinic-a" }] })
      .mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await adapter.createClinicDraft("user-a", {
      name: "Clínica A",
      phone: null,
      desiredPlan: "essencial",
    });

    expect(query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("onboarding_version,onboarding_step"),
      ["Clínica A", null, "essencial", 1, 2]
    );
  });

  it("locks and persists an atomic forward transition", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            onboarding_version: 1,
            onboarding_step: 4,
            onboarding_completed_at: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.transitionOnboarding("clinic-a", {
        version: 1,
        toStep: 6,
      })
    ).resolves.toMatchObject({
      version: 1,
      step: 6,
      completedAt: null,
      changed: true,
    });
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("update clinics"),
      [1, 6, null, "clinic-a"]
    );
  });

  it("does not write again when a transition is retried", async () => {
    const query = vi.fn().mockResolvedValueOnce({
      rows: [
        {
          onboarding_version: 1,
          onboarding_step: 6,
          onboarding_completed_at: null,
        },
      ],
    });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.transitionOnboarding("clinic-a", {
        version: 1,
        toStep: 6,
      })
    ).resolves.toMatchObject({ step: 6, changed: false });
    expect(query).toHaveBeenCalledOnce();
  });

  it("blocks completion until a card-backed trial or subscription exists", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            onboarding_version: 1,
            onboarding_step: 8,
            onboarding_completed_at: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ eligible: false }] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.transitionOnboarding("clinic-a", {
        version: 1,
        toStep: 8,
        complete: true,
      })
    ).rejects.toEqual(
      expect.objectContaining<HttpError>({
        statusCode: 422,
      })
    );
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("completes onboarding after the provider-backed trial is active", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            onboarding_version: 1,
            onboarding_step: 8,
            onboarding_completed_at: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ eligible: true }] })
      .mockResolvedValueOnce({ rows: [] });
    const { adapter } = transactionalAdapter(query);

    await expect(
      adapter.transitionOnboarding("clinic-a", {
        version: 1,
        toStep: 8,
        complete: true,
      })
    ).resolves.toMatchObject({
      version: 1,
      step: 8,
      changed: true,
    });
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("from subscriptions"),
      ["clinic-a"]
    );
    expect(query).toHaveBeenCalledTimes(3);
  });
});
