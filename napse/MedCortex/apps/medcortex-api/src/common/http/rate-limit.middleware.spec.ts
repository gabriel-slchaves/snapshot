import type { NextFunction, Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../config.js", () => ({
  config: {
    appEnvironment: "local",
    redisUrl: undefined,
    rateLimitWindowSeconds: 60,
    rateLimitLoginIp: 5,
    rateLimitLoginAccount: 3,
    rateLimitBootstrapIp: 5,
    rateLimitBootstrapAccount: 3,
    rateLimitResetIp: 5,
    rateLimitResetAccount: 3,
    rateLimitInvitationIp: 5,
    rateLimitInvitationAccount: 3,
    rateLimitProviderIp: 100,
  },
}));

import { MemoryRateLimitStore } from "./rate-limit.store.js";
import {
  createRateLimitMiddleware,
  type AuditEvent,
  type RateLimitAuditCallback,
  type RateLimitSettings,
} from "./rate-limit.middleware.js";

const BASE_SETTINGS: RateLimitSettings = {
  windowSeconds: 60,
  loginIpLimit: 5,
  loginSubjectLimit: 3,
  bootstrapIpLimit: 5,
  bootstrapSubjectLimit: 3,
  passwordResetIpLimit: 5,
  passwordResetSubjectLimit: 3,
  invitationIpLimit: 5,
  invitationSubjectLimit: 3,
  providerIpLimit: 100,
  whatsappIpLimit: 100,
};

function makeRequest(overrides: Partial<Request> = {}): Request {
  return {
    method: "POST",
    path: "/auth/login",
    ip: "1.2.3.4",
    socket: { remoteAddress: "1.2.3.4" },
    body: { email: "user@example.com" },
    headers: {},
    ...overrides,
  } as unknown as Request;
}

function makeResponse(): Response {
  return {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("createRateLimitMiddleware", () => {
  let store: MemoryRateLimitStore;
  let next: NextFunction;
  let onAudit: RateLimitAuditCallback;

  beforeEach(() => {
    store = new MemoryRateLimitStore();
    next = vi.fn();
    onAudit = vi.fn();
  });

  it("returns a generic 429 with Retry-After when the IP limit is exceeded", async () => {
    const middleware = createRateLimitMiddleware({
      settings: { ...BASE_SETTINGS, loginIpLimit: 1 },
      store,
      isLocal: false,
      onAudit,
    });
    await middleware(makeRequest({ body: {} }), makeResponse(), next);
    const response = makeResponse();
    await middleware(makeRequest({ body: {} }), response, next);

    expect(response.status).toHaveBeenCalledWith(429);
    expect(response.setHeader).toHaveBeenCalledWith(
      "Retry-After",
      expect.any(String)
    );
    expect(response.json).toHaveBeenCalledWith({
      ok: false,
      error: {
        code: "rate_limited",
        message: "Muitas tentativas. Tente novamente mais tarde.",
      },
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("normalizes an account across rotating IPs", async () => {
    const middleware = createRateLimitMiddleware({
      settings: {
        ...BASE_SETTINGS,
        loginIpLimit: 999,
        loginSubjectLimit: 1,
      },
      store,
      isLocal: false,
      onAudit,
    });
    await middleware(
      makeRequest({ ip: "10.0.0.1", body: { email: "User@Example.com" } }),
      makeResponse(),
      next
    );
    const response = makeResponse();
    await middleware(
      makeRequest({ ip: "10.0.0.2", body: { email: "user@example.com" } }),
      response,
      next
    );

    expect(response.status).toHaveBeenCalledWith(429);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["/auth/password-reset/confirm", { token: "reset-token" }],
    ["/auth/invitations/accept", { token: "invitation-token" }],
  ])("uses the token subject bucket for %s", async (path, body) => {
    const middleware = createRateLimitMiddleware({
      settings: {
        ...BASE_SETTINGS,
        passwordResetIpLimit: 999,
        passwordResetSubjectLimit: 1,
        invitationIpLimit: 999,
        invitationSubjectLimit: 1,
      },
      store,
      isLocal: false,
      onAudit,
    });
    await middleware(
      makeRequest({ ip: "11.0.0.1", path, body }),
      makeResponse(),
      next
    );
    const response = makeResponse();
    await middleware(
      makeRequest({ ip: "11.0.0.2", path, body }),
      response,
      next
    );

    expect(response.status).toHaveBeenCalledWith(429);
  });

  it.each([
    ["GET", "/whatsapp/meta/webhook", "whatsappIpLimit"],
    ["POST", "/webhooks/evolution", "providerIpLimit"],
  ] as const)("limits %s %s and bypasses OPTIONS", async (method, path, limit) => {
    const middleware = createRateLimitMiddleware({
      settings: { ...BASE_SETTINGS, [limit]: 1 },
      store,
      isLocal: false,
      onAudit,
    });
    await middleware(
      makeRequest({ method, path, body: {} }),
      makeResponse(),
      next
    );
    const response = makeResponse();
    await middleware(makeRequest({ method, path, body: {} }), response, next);
    expect(response.status).toHaveBeenCalledWith(429);

    const optionsNext = vi.fn();
    await middleware(
      makeRequest({ method: "OPTIONS", path }),
      makeResponse(),
      optionsNext
    );
    expect(optionsNext).toHaveBeenCalledOnce();
  });

  it("ignores X-Forwarded-For and keeps raw identifiers out of audit events", async () => {
    const middleware = createRateLimitMiddleware({
      settings: { ...BASE_SETTINGS, loginIpLimit: 1 },
      store,
      isLocal: false,
      onAudit,
    });
    await middleware(
      makeRequest({
        headers: { "x-forwarded-for": "9.9.9.9" },
        ip: "1.2.3.4",
        body: { email: "secret@example.com" },
      }),
      makeResponse(),
      next
    );
    await middleware(
      makeRequest({
        headers: { "x-forwarded-for": "8.8.8.8" },
        ip: "1.2.3.4",
        body: { email: "secret@example.com" },
      }),
      makeResponse(),
      next
    );

    const events = (
      onAudit as ReturnType<typeof vi.fn>
    ).mock.calls.map(([event]: [AuditEvent]) => event);
    expect(events).not.toHaveLength(0);
    for (const event of events) {
      expect(event.hash).not.toContain("1.2.3.4");
      expect(event.hash).not.toContain("9.9.9.9");
      expect(event.hash).not.toContain("8.8.8.8");
      expect(event.hash).not.toContain("secret@example.com");
    }
  });

  it("audits store errors and fails closed outside local but open locally", async () => {
    const brokenStore = {
      consume: vi.fn().mockRejectedValue(new Error("redis down")),
    };
    const production = createRateLimitMiddleware({
      settings: BASE_SETTINGS,
      store: brokenStore,
      isLocal: false,
      onAudit,
    });
    const productionResponse = makeResponse();
    const productionNext = vi.fn();
    await production(makeRequest(), productionResponse, productionNext);
    expect(productionResponse.status).toHaveBeenCalledWith(429);
    expect(productionNext).not.toHaveBeenCalled();

    const events = (
      onAudit as ReturnType<typeof vi.fn>
    ).mock.calls.map(([event]: [AuditEvent]) => event);
    expect(
      events.some(event => event.type === "rate_limit_store_error")
    ).toBe(true);

    const localNext = vi.fn();
    const local = createRateLimitMiddleware({
      settings: BASE_SETTINGS,
      store: brokenStore,
      isLocal: true,
      onAudit,
    });
    await local(makeRequest(), makeResponse(), localNext);
    expect(localNext).toHaveBeenCalledOnce();
  });

  it("keeps the memory store within its configured bound", async () => {
    const bounded = new MemoryRateLimitStore({ maxKeys: 3 });
    await bounded.consume("k1", 10, 60);
    await bounded.consume("k2", 10, 60);
    await bounded.consume("k3", 10, 60);
    await bounded.consume("k4", 10, 60);
    expect(bounded.size).toBeLessThanOrEqual(3);
  });

  it("reclaims expired memory entries deterministically", async () => {
    let now = 1_000_000;
    const expiring = new MemoryRateLimitStore({
      maxKeys: 2,
      clock: () => now,
      pruneEveryOperations: 1,
    });
    await expiring.consume("old-1", 10, 1);
    await expiring.consume("old-2", 10, 1);
    now += 2_000;
    await expiring.consume("fresh", 10, 60);
    expect(expiring.size).toBe(1);
  });
});
