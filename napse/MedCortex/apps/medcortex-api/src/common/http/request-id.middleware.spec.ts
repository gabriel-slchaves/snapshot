import { describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { getRequestId, requestIdMiddleware } from "./request-id.middleware.js";
import { CORTEXOS_API_SERVICE_NAME } from "../../service-identity.js";

function request(
  headers: Request["headers"] = {},
  requestId?: string
): Request {
  return { headers, requestId } as unknown as Request;
}

describe("request ID middleware", () => {
  it("prefers the request-scoped ID", () => {
    expect(
      getRequestId(request({ "x-request-id": "header-id" }, "scoped-id"))
    ).toBe("scoped-id");
  });

  it("falls back when a candidate exceeds the audit limit", () => {
    expect(
      getRequestId(
        request({
          "x-request-id": "x".repeat(201),
          "x-correlation-id": "safe-correlation",
        })
      )
    ).toBe("safe-correlation");
  });

  it("generates a bounded UUID when no safe header exists", () => {
    const value = getRequestId(
      request({
        "x-request-id": "x".repeat(201),
        "x-correlation-id": "y".repeat(201),
      })
    );

    expect(value).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(value.length).toBeLessThanOrEqual(200);
  });

  it("stores and exposes the normalized request ID", () => {
    const setHeader = vi.fn();
    const next = vi.fn() as NextFunction;
    const req = request({ "x-request-id": "  request-123  " });

    requestIdMiddleware(req, { setHeader } as unknown as Response, next);

    expect((req as Request & { requestId?: string }).requestId).toBe(
      "request-123"
    );
    expect(setHeader).toHaveBeenCalledWith("X-Request-Id", "request-123");
    expect(setHeader).toHaveBeenCalledWith(
      "X-Backend-Service",
      CORTEXOS_API_SERVICE_NAME
    );
    expect(next).toHaveBeenCalledOnce();
  });
});
