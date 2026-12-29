import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DATABASE_URL =
    "postgresql://audit_test:audit_test@127.0.0.1:5432/audit_test";
});

import { AuthController } from "../auth/http/auth.controller.js";
import { BillingController } from "../billing/http/billing.controller.js";
import { ClinicOperationsController } from "../clinic-operations/http/clinic-operations.controller.js";
import { HttpError } from "../../errors.js";
import { TeamController } from "../team/http/team.controller.js";
import { WebhooksController } from "../webhooks/http/webhooks.controller.js";
import { WhatsAppController } from "../whatsapp/http/whatsapp.controller.js";

const CLINIC_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const TARGET_ID = "33333333-3333-4333-8333-333333333333";

function request(
  overrides: Partial<Request & { requestId: string }> = {}
): Request {
  return {
    headers: {},
    requestId: "request-123",
    ...overrides,
  } as unknown as Request;
}

function auditMock() {
  return {
    record: vi.fn().mockResolvedValue({
      id: TARGET_ID,
      sequence: 1,
      eventHash: "a".repeat(64),
      createdAt: new Date(0).toISOString(),
    }),
  };
}

describe("audit domain emissions", () => {
  it("audits authentication without credentials", async () => {
    const audit = auditMock();
    const login = vi.fn().mockResolvedValue({
      user: { id: USER_ID },
      memberships: [{ clinicId: CLINIC_ID }],
      token: "session-secret",
      csrfToken: "csrf-secret",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    const auth = { port: () => ({ login }) };
    const response = { cookie: vi.fn() } as unknown as Response;
    const controller = new AuthController(auth as never, audit as never);

    await controller.login(request(), response, {
      email: "person@example.test",
      password: "super-secret",
    });

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        domain: "auth",
        action: "auth.login",
        actorId: USER_ID,
        clinicId: CLINIC_ID,
        requestId: "request-123",
      })
    );
    const serialized = JSON.stringify(audit.record.mock.calls);
    expect(serialized).not.toContain("person@example.test");
    expect(serialized).not.toContain("super-secret");
    expect(serialized).not.toContain("session-secret");
  });

  it("audits denied authentication without exposing credentials", async () => {
    const audit = auditMock();
    const login = vi
      .fn()
      .mockRejectedValue(new HttpError(401, "raw-auth-error"));
    const controller = new AuthController(
      { port: () => ({ login }) } as never,
      audit as never
    );

    await expect(
      controller.login(request(), { cookie: vi.fn() } as unknown as Response, {
        email: "unknown@example.test",
        password: "rejected-secret",
      })
    ).rejects.toMatchObject({ statusCode: 401 });

    expect(audit.record).toHaveBeenCalledWith({
      domain: "auth",
      action: "auth.login",
      outcome: "denied",
      actorType: "anonymous",
      metadata: { reasonCode: "invalid_credentials" },
      requestId: "request-123",
    });
    const serialized = JSON.stringify(audit.record.mock.calls);
    expect(serialized).not.toContain("unknown@example.test");
    expect(serialized).not.toContain("rejected-secret");
    expect(serialized).not.toContain("raw-auth-error");
  });

  it("audits team mutations with safe metadata", async () => {
    const audit = auditMock();
    const auth = {
      assertMutationRequest: vi.fn(),
      authenticateRequest: vi.fn().mockResolvedValue({ id: USER_ID }),
    };
    const team = {
      updatePlan: vi.fn().mockResolvedValue({ planId: "professional" }),
    };
    const controller = new TeamController(
      auth as never,
      team as never,
      audit as never
    );

    await controller.updatePlan(request(), CLINIC_ID, {
      planId: "professional",
    });

    expect(audit.record).toHaveBeenCalledWith({
      domain: "team",
      action: "team.plan_updated",
      outcome: "success",
      actorType: "user",
      actorId: USER_ID,
      clinicId: CLINIC_ID,
      targetType: "clinic",
      targetId: CLINIC_ID,
      metadata: { planId: "professional" },
      requestId: "request-123",
    });
  });

  it("audits scheduling mutations without appointment values", async () => {
    const audit = auditMock();
    const auth = {
      assertMutationRequest: vi.fn(),
      resolveClinicRequestAccess: vi
        .fn()
        .mockResolvedValue({ userId: USER_ID, clinicId: CLINIC_ID }),
    };
    const clinics = {
      createAppointment: vi.fn().mockResolvedValue({ id: TARGET_ID }),
    };
    const controller = new ClinicOperationsController(
      auth as never,
      clinics as never,
      audit as never
    );
    const body = {
      patientId: "patient-secret",
      notes: "clinical-secret",
      startsAt: "2026-08-01T12:00:00.000Z",
    };

    await controller.createAppointment(request(), CLINIC_ID, body);

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        domain: "scheduling",
        action: "scheduling.appointment_created",
        actorId: USER_ID,
        clinicId: CLINIC_ID,
        targetId: TARGET_ID,
        metadata: {
          changedFields: ["notes", "patientId", "startsAt"],
        },
      })
    );
    const serialized = JSON.stringify(audit.record.mock.calls);
    expect(serialized).not.toContain("patient-secret");
    expect(serialized).not.toContain("clinical-secret");
  });

  it("audits SaaS billing mutations without payment details", async () => {
    const audit = auditMock();
    const auth = {
      assertMutationRequest: vi.fn(),
      resolveClinicRequestAccess: vi
        .fn()
        .mockResolvedValue({ userId: USER_ID }),
    };
    const billing = {
      updateClinicPayment: vi.fn().mockResolvedValue({ id: TARGET_ID }),
    };
    const controller = new BillingController(
      auth as never,
      billing as never,
      audit as never
    );

    await controller.updatePayment(request(), CLINIC_ID, TARGET_ID, {
      billingType: "PIX",
      dueDate: "2026-08-15",
    });

    expect(audit.record).toHaveBeenCalledWith({
      domain: "billing",
      action: "billing.payment_updated",
      outcome: "success",
      actorType: "user",
      actorId: USER_ID,
      clinicId: CLINIC_ID,
      targetType: "payment",
      targetId: TARGET_ID,
      metadata: {
        billingType: "PIX",
        dueDateChanged: true,
      },
      requestId: "request-123",
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("2026-08-15");
  });

  it("audits provider integration only after successful ingestion", async () => {
    const audit = auditMock();
    const whatsApp = {
      ingestWebhook: vi.fn().mockResolvedValue({ received: true }),
    };
    const controller = new WebhooksController(
      whatsApp as never,
      {} as never,
      {} as never,
      {} as never,
      audit as never
    );
    const req = request({
      rawBody: Buffer.from('{"access_token":"provider-secret"}'),
      headers: { "x-hub-signature-256": "signature-secret" },
    } as never);

    await controller.receiveMeta(req);

    expect(audit.record).toHaveBeenCalledWith({
      domain: "integrations",
      action: "integrations.meta_webhook_received",
      outcome: "success",
      actorType: "provider",
      actorId: "meta",
      targetType: "webhook",
      requestId: "request-123",
    });
    const serialized = JSON.stringify(audit.record.mock.calls);
    expect(serialized).not.toContain("provider-secret");
    expect(serialized).not.toContain("signature-secret");
  });

  it("does not emit a success event when provider ingestion fails", async () => {
    const audit = auditMock();
    const whatsApp = {
      ingestWebhook: vi.fn().mockRejectedValue(new HttpError(401, "invalid")),
    };
    const controller = new WebhooksController(
      whatsApp as never,
      {} as never,
      {} as never,
      {} as never,
      audit as never
    );

    await expect(controller.receiveMeta(request())).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("audits agent output without message text", async () => {
    const audit = auditMock();
    const auth = {
      assertMutationRequest: vi.fn(),
      authenticateRequest: vi.fn().mockResolvedValue({ id: USER_ID }),
      getRequestSessionToken: vi.fn().mockReturnValue("session-secret"),
    };
    const whatsApp = {
      sendMessage: vi.fn().mockResolvedValue({ id: TARGET_ID }),
    };
    const controller = new WhatsAppController(
      whatsApp as never,
      auth as never,
      audit as never
    );

    await controller.sendMessage(request(), {
      sourceMessageId: "source-1",
      originJobId: "job-1",
      agentRunId: "run-1",
      text: "patient message must remain private",
    });

    expect(audit.record).toHaveBeenCalledWith({
      domain: "agent",
      action: "agent.message_sent",
      outcome: "success",
      actorType: "user",
      actorId: USER_ID,
      targetType: "message",
      targetId: TARGET_ID,
      requestId: "request-123",
    });
    const serialized = JSON.stringify(audit.record.mock.calls);
    expect(serialized).not.toContain("patient message must remain private");
    expect(serialized).not.toContain("session-secret");
  });
});
