import type { Request } from "express";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../auth/application/auth.service.js", () => ({
  AuthService: class AuthService {},
}));
vi.mock("../../audit/audit.service.js", () => ({
  AuditService: class AuditService {},
}));

import { ClinicOperationsController } from "./clinic-operations.controller.js";

describe("ClinicOperationsController onboarding transition API", () => {
  it("authorizes management and delegates the canonical command", async () => {
    const request = { headers: {} } as Request;
    const auth = {
      assertMutationRequest: vi.fn().mockResolvedValue(undefined),
      resolveClinicRequestAccess: vi.fn().mockResolvedValue({
        userId: "user-a",
        clinicId: "clinic-a",
      }),
    };
    const clinics = {
      transitionOnboarding: vi.fn().mockResolvedValue({
        version: 1,
        step: 5,
        completedAt: null,
        changed: true,
      }),
    };
    const controller = new ClinicOperationsController(
      auth as never,
      clinics as never,
      { record: vi.fn() } as never
    );

    await expect(
      controller.transitionOnboarding(request, "clinic-a", {
        version: 1,
        toStep: 5,
        complete: false,
      })
    ).resolves.toMatchObject({ version: 1, step: 5, changed: true });
    expect(auth.resolveClinicRequestAccess).toHaveBeenCalledWith(
      request,
      "clinic-a",
      true
    );
    expect(clinics.transitionOnboarding).toHaveBeenCalledWith(
      "clinic-a",
      {
        version: 1,
        toStep: 5,
        complete: false,
      }
    );
  });
});
