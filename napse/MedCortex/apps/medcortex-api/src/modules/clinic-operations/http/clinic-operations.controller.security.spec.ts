import type { Request } from "express";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "../../../errors.js";

vi.mock("../../auth/application/auth.service.js", () => ({
  AuthService: class AuthService {},
}));
vi.mock("../../audit/audit.service.js", () => ({
  AuditService: class AuditService {},
}));

import { ClinicOperationsController } from "./clinic-operations.controller.js";

function request() {
  return { headers: {} } as Request;
}

function fixture() {
  const auth = {
    assertMutationRequest: vi.fn().mockResolvedValue(undefined),
    resolveClinicRequestAccess: vi.fn().mockResolvedValue({
      ok: true,
      userId: "user-a",
      clinicId: "clinic-a",
    }),
    authenticateRequest: vi.fn(),
  };
  const clinics = {
    listPatients: vi.fn().mockResolvedValue([]),
    createPatient: vi.fn().mockResolvedValue({ id: "patient-a" }),
    updatePatient: vi.fn(),
    deletePatient: vi.fn(),
    listProfessionals: vi
      .fn()
      .mockResolvedValue([
        { id: "member-a", name: "Dra. Ana", role: "doctor" },
      ]),
  };
  const audit = { record: vi.fn() };
  const controller = new ClinicOperationsController(
    auth as never,
    clinics as never,
    audit as never
  );

  return { auth, clinics, controller };
}

describe("ClinicOperationsController tenant isolation", () => {
  it("does not read another clinic when membership is denied", async () => {
    const { auth, clinics, controller } = fixture();
    auth.resolveClinicRequestAccess.mockRejectedValue(
      new HttpError(403, "cross-tenant access denied")
    );

    await expect(
      controller.patients(request(), "clinic-b")
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(auth.resolveClinicRequestAccess).toHaveBeenCalledWith(
      expect.anything(),
      "clinic-b",
      false
    );
    expect(clinics.listPatients).not.toHaveBeenCalled();
  });

  it("does not mutate another clinic when access is denied", async () => {
    const { auth, clinics, controller } = fixture();
    auth.resolveClinicRequestAccess.mockRejectedValue(
      new HttpError(403, "cross-tenant mutation denied")
    );

    await expect(
      controller.createPatient(request(), "clinic-b", {
        full_name: "Patient B",
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(auth.assertMutationRequest).toHaveBeenCalledOnce();
    expect(clinics.createPatient).not.toHaveBeenCalled();
  });

  it("passes the authorized clinic ID unchanged to persistence", async () => {
    const { clinics, controller } = fixture();

    await controller.createPatient(request(), "clinic-a", {
      full_name: "Patient A",
    });

    expect(clinics.createPatient).toHaveBeenCalledWith("clinic-a", {
      full_name: "Patient A",
    });
  });

  it("lists professionals only after clinic membership is resolved", async () => {
    const { auth, clinics, controller } = fixture();

    await expect(
      controller.professionals(request(), "clinic-a")
    ).resolves.toEqual([{ id: "member-a", name: "Dra. Ana", role: "doctor" }]);
    expect(auth.resolveClinicRequestAccess).toHaveBeenCalledWith(
      expect.anything(),
      "clinic-a",
      false
    );
    expect(clinics.listProfessionals).toHaveBeenCalledWith("clinic-a");
  });
});
