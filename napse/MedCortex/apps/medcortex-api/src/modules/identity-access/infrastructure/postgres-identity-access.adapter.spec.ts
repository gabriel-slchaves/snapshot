import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../../../errors.js";
import { PostgresIdentityAccessAdapter } from "./postgres-identity-access.adapter.js";

vi.mock("argon2", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("argon2id-test-hash"),
    verify: vi.fn().mockResolvedValue(true),
    argon2id: 2,
  },
}));

function emailMock() {
  return {
    sendInvitation: vi.fn(),
    sendPasswordReset: vi.fn(),
  };
}

function databaseMock() {
  const client = { query: vi.fn() };
  const db = {
    query: vi.fn(),
    transaction: vi.fn(
      async (operation: (value: typeof client) => Promise<unknown>) =>
        operation(client)
    ),
  };
  return { client, db };
}

function expectStatus(error: unknown, statusCode: number) {
  expect(error).toBeInstanceOf(HttpError);
  expect((error as HttpError).statusCode).toBe(statusCode);
}

describe("PostgresIdentityAccessAdapter security flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads only active, unexpired and non-revoked sessions", async () => {
    const { db } = databaseMock();
    db.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await expect(adapter.getSession("session-token")).resolves.toBeNull();
    const sql = String(db.query.mock.calls[0][0]);
    expect(sql).toContain("s.revoked_at is null");
    expect(sql).toContain("s.expires_at > now()");
    expect(sql).toContain("u.status <> 'disabled'");
    expect(db.query.mock.calls[0][1]).not.toContain("session-token");
  });

  it("binds CSRF verification to the active session hash", async () => {
    const { db } = databaseMock();
    db.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await expect(
      adapter.verifyCsrf("session-token", "csrf-token")
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(String(db.query.mock.calls[0][0])).toContain(
      "revoked_at is null and expires_at > now()"
    );
    expect(db.query.mock.calls[0][1]).not.toContain("session-token");
  });

  it("claims a reset token atomically and revokes every active session", async () => {
    const { client, db } = databaseMock();
    client.query
      .mockResolvedValueOnce({
        rows: [{ id: "reset-1", user_id: "user-a" }],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await adapter.resetPassword("reset-token", "new-password");

    expect(db.query).not.toHaveBeenCalled();
    expect(String(client.query.mock.calls[0][0])).toContain(
      "update password_reset_tokens"
    );
    expect(String(client.query.mock.calls[0][0])).toContain(
      "consumed_at is null"
    );
    expect(String(client.query.mock.calls[0][0])).toContain(
      "returning id, user_id"
    );
    expect(String(client.query.mock.calls[2][0])).toContain(
      "update sessions set revoked_at = now()"
    );
    expect(client.query.mock.calls[2][1]).toEqual(["user-a"]);
  });

  it("does not reveal whether a reset email belongs to a user", async () => {
    const { db } = databaseMock();
    const email = emailMock();
    db.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      email as never
    );

    await expect(
      adapter.requestPasswordReset("unknown@example.test")
    ).resolves.toEqual({});
    expect(email.sendPasswordReset).not.toHaveBeenCalled();
  });

  it("rejects a consumed reset token before changing credentials", async () => {
    const { client, db } = databaseMock();
    client.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    try {
      await adapter.resetPassword("consumed-token", "new-password");
      throw new Error("Expected consumed reset token to fail.");
    } catch (error) {
      expectStatus(error, 400);
    }
    expect(client.query).toHaveBeenCalledOnce();
  });

  it("claims an invitation atomically before activating the invited user", async () => {
    const { client, db } = databaseMock();
    client.query
      .mockResolvedValueOnce({
        rows: [{ id: "invite-1", email: "invitee@example.test" }],
      })
      .mockResolvedValueOnce({ rows: [{ id: "user-b" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await adapter.acceptInvitation("invitation-token", "new-password");

    expect(String(client.query.mock.calls[0][0])).toContain(
      "update invitations"
    );
    expect(String(client.query.mock.calls[0][0])).toContain(
      "consumed_at is null"
    );
    expect(String(client.query.mock.calls[0][0])).toContain(
      "returning id, email"
    );
    expect(client.query.mock.calls[1][1]).toEqual(["invitee@example.test"]);
    expect(client.query.mock.calls[3][1]).toEqual(["user-b"]);
  });

  it("does not create invitations for a non-owner clinic member", async () => {
    const { db } = databaseMock();
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );
    vi.spyOn(adapter, "ensureClinicOwnerAccess").mockRejectedValue(
      new HttpError(403, "owner required")
    );

    await expect(
      adapter.createClinicMember("clinic-a", "user-a", {
        fullName: "Invitee",
        email: "invitee@example.test",
        accessLevel: "doctor",
        areaId: null,
        specialties: [],
        licenseCode: null,
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it("serializes invitations and rejects a seat above the active entitlement", async () => {
    const { client, db } = databaseMock();
    const email = emailMock();
    client.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            plan_key: "essencial",
            max_doctors: 1,
            max_secretaries: 0,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ used_doctors: "1", used_secretaries: "0" }],
      });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      email as never
    );
    vi.spyOn(adapter, "ensureClinicOwnerAccess").mockResolvedValue({
      role: "owner",
      is_admin: true,
    });

    await expect(
      adapter.createClinicMember("clinic-a", "owner-a", {
        fullName: "Novo profissional",
        email: "doctor@example.test",
        accessLevel: "doctor",
        areaId: "medicina",
        specialties: [],
        licenseCode: null,
      })
    ).rejects.toMatchObject({ statusCode: 409 });

    expect(String(client.query.mock.calls[0][0])).toContain(
      "pg_advisory_xact_lock"
    );
    expect(
      client.query.mock.calls.some(call =>
        String(call[0]).includes("insert into users")
      )
    ).toBe(false);
    expect(email.sendInvitation).not.toHaveBeenCalled();
  });

  it("rejects a role change that would exceed the target seat limit", async () => {
    const { client, db } = databaseMock();
    client.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "membership-a",
            clinic_id: "clinic-a",
            user_id: "user-a",
            role: "secretary",
            is_admin: false,
            area_id: null,
            specialties: [],
            license_code: null,
            created_at: "2026-07-01T12:00:00.000Z",
            full_name: "Secretária",
            email: "secretary@example.test",
            avatar_url: null,
            status: "active",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            plan_key: "essencial",
            max_doctors: 1,
            max_secretaries: 1,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ used_doctors: "1", used_secretaries: "1" }],
      });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );
    vi.spyOn(adapter, "ensureClinicOwnerAccess").mockResolvedValue({
      role: "owner",
      is_admin: true,
    });

    await expect(
      adapter.updateClinicMember(
        "clinic-a",
        "membership-a",
        "owner-a",
        {
          fullName: "Novo profissional",
          accessLevel: "doctor",
          areaId: "medicina",
          specialties: [],
          licenseCode: null,
        }
      )
    ).rejects.toMatchObject({ statusCode: 409 });

    expect(String(client.query.mock.calls[0][0])).toContain(
      "pg_advisory_xact_lock"
    );
    expect(
      client.query.mock.calls.some(call =>
        String(call[0]).includes("update clinic_members set")
      )
    ).toBe(false);
  });

  it("rolls back invitation acceptance semantics when the user is absent", async () => {
    const { client, db } = databaseMock();
    client.query
      .mockResolvedValueOnce({
        rows: [{ id: "invite-1", email: "missing@example.test" }],
      })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    try {
      await adapter.acceptInvitation("invitation-token", "new-password");
      throw new Error("Expected missing invited user to fail.");
    } catch (error) {
      expectStatus(error, 404);
    }
    expect(client.query).toHaveBeenCalledTimes(2);
  });

  it("scopes explicit session revocation to its owning user", async () => {
    const { db } = databaseMock();
    db.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await adapter.revokeSession("session-b", "user-a");

    expect(String(db.query.mock.calls[0][0])).toContain(
      "id = $1 and user_id = $2"
    );
    expect(db.query.mock.calls[0][1]).toEqual(["session-b", "user-a"]);
  });

  it("requires an exact user-clinic membership pair", async () => {
    const { db } = databaseMock();
    db.query.mockResolvedValueOnce({ rows: [] });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    await expect(
      adapter.ensureClinicAccess("user-a", "clinic-b")
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(db.query.mock.calls[0][1]).toEqual(["user-a", "clinic-b"]);
    expect(String(db.query.mock.calls[0][0])).toContain(
      "user_id = $1 and clinic_id = $2"
    );
  });

  it("normalizes legacy member areas and specialties on reads", async () => {
    const { db } = databaseMock();
    db.query
      .mockResolvedValueOnce({ rows: [{ role: "owner", is_admin: true }] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "membership-a",
            clinic_id: "clinic-a",
            user_id: "user-a",
            role: "doctor",
            is_admin: false,
            area_id: "clinica_geral",
            specialties: ["Clinica geral", "cardiologia", "Cardiologia"],
            license_code: "CRM 1",
            created_at: "2026-07-01T12:00:00.000Z",
            full_name: "Dra. Maria",
            email: "maria@example.test",
            avatar_url: null,
            status: "active",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            plan_key: "professional",
            max_doctors: 5,
            max_secretaries: 1,
          },
        ],
      });
    const adapter = new PostgresIdentityAccessAdapter(
      db as never,
      emailMock() as never
    );

    const result = (await adapter.listClinicMembers(
      "clinic-a",
      "user-a"
    )) as {
      members: Array<{ areaId: string | null; specialties: string[] }>;
    };

    expect(result.members[0]).toMatchObject({
      areaId: "medicina",
      specialties: ["Clínica Geral", "Cardiologia"],
    });
  });
});
