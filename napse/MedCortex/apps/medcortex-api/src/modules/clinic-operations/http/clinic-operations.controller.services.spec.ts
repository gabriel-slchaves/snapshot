import type { Request } from "express";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../auth/application/auth.service.js", () => ({
  AuthService: class AuthService {},
}));
vi.mock("../../audit/audit.service.js", () => ({
  AuditService: class AuditService {},
}));

import { ClinicOperationsController } from "./clinic-operations.controller.js";

function fixture() {
  const auth = {
    assertMutationRequest: vi.fn().mockResolvedValue(undefined),
    resolveClinicRequestAccess: vi.fn().mockResolvedValue({
      userId: "user-a",
      clinicId: "clinic-a",
    }),
  };
  const clinics = {
    createService: vi.fn().mockResolvedValue({ id: "service-a" }),
    updateService: vi.fn().mockResolvedValue({
      id: "service-a",
      name: "Retorno",
    }),
    deleteService: vi
      .fn()
      .mockResolvedValue({ linkedAppointments: 2 }),
  };
  const controller = new ClinicOperationsController(
    auth as never,
    clinics as never,
    { record: vi.fn() } as never
  );

  return {
    auth,
    clinics,
    controller,
    request: { headers: {} } as Request,
  };
}

describe("ClinicOperationsController service API", () => {
  it("creates and updates services only after management authorization", async () => {
    const { auth, clinics, controller, request } = fixture();
    const createInput = {
      name: "Consulta",
      mode: "in_person",
      duration_minutes: 30,
      price_brl: 250,
    };

    await controller.createService(request, "clinic-a", createInput);
    await controller.updateService(request, "clinic-a", "service-a", {
      name: "Retorno",
    });

    expect(auth.resolveClinicRequestAccess).toHaveBeenCalledTimes(2);
    expect(auth.resolveClinicRequestAccess).toHaveBeenCalledWith(
      request,
      "clinic-a",
      true
    );
    expect(clinics.createService).toHaveBeenCalledWith(
      "clinic-a",
      createInput
    );
    expect(clinics.updateService).toHaveBeenCalledWith(
      "clinic-a",
      "service-a",
      { name: "Retorno" }
    );
  });

  it("returns the number of historical appointment links on soft delete", async () => {
    const { clinics, controller, request } = fixture();

    await expect(
      controller.deleteService(request, "clinic-a", "service-a")
    ).resolves.toEqual({
      deleted: true,
      linkedAppointments: 2,
    });
    expect(clinics.deleteService).toHaveBeenCalledWith(
      "clinic-a",
      "service-a"
    );
  });
});
