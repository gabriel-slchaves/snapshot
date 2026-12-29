import type { Request } from "express";
import { describe, expect, it, vi } from "vitest";
import { config } from "../../../config.js";
import { HttpError } from "../../../errors.js";
import type { IdentityAccessPort } from "../../identity-access/domain/identity-access.port.js";
import { AuthService } from "./auth.service.js";

function identityMock() {
  return {
    authenticateAccessToken: vi.fn(),
    verifyCsrf: vi.fn(),
    ensureClinicAccess: vi.fn(),
    ensureClinicPlanAccess: vi.fn(),
  } as unknown as IdentityAccessPort;
}

function request(headers: Record<string, string | undefined> = {}): Request {
  return {
    headers,
  } as unknown as Request;
}

function expectStatus(error: unknown, statusCode: number) {
  expect(error).toBeInstanceOf(HttpError);
  expect((error as HttpError).statusCode).toBe(statusCode);
}

describe("AuthService security boundaries", () => {
  it("reads and decodes only the configured session cookie", () => {
    const auth = new AuthService(identityMock());
    const token = auth.getRequestSessionToken(
      request({
        cookie: `other=value; ${config.sessionCookieName}=session%2Btoken`,
      })
    );

    expect(token).toBe("session+token");
  });

  it("rejects requests without a session cookie", () => {
    const auth = new AuthService(identityMock());

    try {
      auth.getRequestSessionToken(request());
      throw new Error("Expected missing session to fail.");
    } catch (error) {
      expectStatus(error, 401);
    }
  });

  it("requires a CSRF header before consulting persistence", async () => {
    const identity = identityMock();
    const auth = new AuthService(identity);

    await expect(
      auth.assertMutationRequest(
        request({ cookie: `${config.sessionCookieName}=session-token` })
      )
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(identity.verifyCsrf).not.toHaveBeenCalled();
  });

  it("rejects a mismatched browser origin before CSRF verification", async () => {
    const identity = identityMock();
    const auth = new AuthService(identity);
    const originalOrigin = config.publicAppOrigin;
    Object.assign(config, { publicAppOrigin: "https://app.example.test" });

    try {
      await expect(
        auth.assertMutationRequest(
          request({
            cookie: `${config.sessionCookieName}=session-token`,
            "x-csrf-token": "csrf-token",
            origin: "https://attacker.example.test",
          })
        )
      ).rejects.toMatchObject({ statusCode: 403 });
      expect(identity.verifyCsrf).not.toHaveBeenCalled();
    } finally {
      Object.assign(config, { publicAppOrigin: originalOrigin });
    }
  });

  it("verifies the session-bound CSRF token for an allowed origin", async () => {
    const identity = identityMock();
    const auth = new AuthService(identity);
    const originalOrigin = config.publicAppOrigin;
    Object.assign(config, { publicAppOrigin: "https://app.example.test" });

    try {
      await auth.assertMutationRequest(
        request({
          cookie: `${config.sessionCookieName}=session-token`,
          "x-csrf-token": "csrf-token",
          origin: "https://app.example.test/",
        })
      );
      expect(identity.verifyCsrf).toHaveBeenCalledWith(
        "session-token",
        "csrf-token"
      );
    } finally {
      Object.assign(config, { publicAppOrigin: originalOrigin });
    }
  });

  it("checks clinic membership using the authenticated session token", async () => {
    const identity = identityMock();
    vi.mocked(identity.authenticateAccessToken).mockResolvedValue({
      id: "user-a",
      email: "a@example.test",
      fullName: "User A",
      avatarUrl: null,
    });
    vi.mocked(identity.ensureClinicAccess).mockResolvedValue({
      role: "doctor",
      is_admin: false,
    });
    const auth = new AuthService(identity);

    const result = await auth.resolveClinicRequestAccess(
      request({ cookie: `${config.sessionCookieName}=session-a` }),
      "clinic-a"
    );

    expect(result).toMatchObject({ userId: "user-a", clinicId: "clinic-a" });
    expect(identity.ensureClinicAccess).toHaveBeenCalledWith(
      "user-a",
      "clinic-a"
    );
  });

  it("uses the stricter plan permission for managed clinic requests", async () => {
    const identity = identityMock();
    vi.mocked(identity.authenticateAccessToken).mockResolvedValue({
      id: "user-a",
      email: "a@example.test",
      fullName: "User A",
      avatarUrl: null,
    });
    vi.mocked(identity.ensureClinicPlanAccess).mockRejectedValue(
      new HttpError(403, "denied")
    );
    const auth = new AuthService(identity);

    await expect(
      auth.resolveClinicRequestAccess(
        request({ cookie: `${config.sessionCookieName}=session-a` }),
        "clinic-b",
        true
      )
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(identity.ensureClinicPlanAccess).toHaveBeenCalledWith(
      "user-a",
      "clinic-b"
    );
    expect(identity.ensureClinicAccess).not.toHaveBeenCalled();
  });
});
