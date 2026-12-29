import type { NextFunction, Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createOperationalAuthMiddleware } from "./operational-auth";

function makeMocks(
  overrides: Partial<{
    authHeader: string | string[] | undefined;
  }> = {},
): {
  req: Partial<Request>;
  res: {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
    setHeader: ReturnType<typeof vi.fn>;
    _status: number;
    _body: unknown;
    _headers: Record<string, string>;
  };
  next: ReturnType<typeof vi.fn>;
} {
  const statusMock = vi.fn();
  const jsonMock = vi.fn();
  const setHeaderMock = vi.fn();

  const res = {
    _status: 0,
    _body: undefined as unknown,
    _headers: {} as Record<string, string>,
    status: statusMock,
    json: jsonMock,
    setHeader: setHeaderMock,
  };

  statusMock.mockImplementation((code: number) => {
    res._status = code;
    return res;
  });

  jsonMock.mockImplementation((body: unknown) => {
    res._body = body;
    return res;
  });

  setHeaderMock.mockImplementation((name: string, value: string) => {
    res._headers[name] = value;
    return res;
  });

  const authHeader = overrides.authHeader;
  const req: Partial<Request> = {
    headers:
      authHeader !== undefined
        ? { authorization: authHeader as string }
        : {},
  };

  const next = vi.fn() as ReturnType<typeof vi.fn>;

  return { req, res, next };
}

const VALID_TOKEN = "super-secret-token-abc123";

describe("createOperationalAuthMiddleware", () => {
  describe("when no expectedToken is configured", () => {
    it.each([undefined, "", "   "])(
      "responds 503 for an absent or blank token",
      (configuredToken) => {
        const middleware = createOperationalAuthMiddleware(configuredToken);
        const { req, res, next } = makeMocks({
          authHeader: `Bearer ${VALID_TOKEN}`,
        });

        middleware(
          req as Request,
          res as unknown as Response,
          next as NextFunction,
        );

        expect(res._status).toBe(503);
        expect(res._body).toEqual({
          statusCode: 503,
          message: "Operational diagnostics unavailable",
        });
        expect(res._headers["WWW-Authenticate"]).toBeUndefined();
        expect(next).not.toHaveBeenCalled();
      },
    );
  });

  describe("when expectedToken is configured", () => {
    let middleware: ReturnType<typeof createOperationalAuthMiddleware>;

    beforeEach(() => {
      middleware = createOperationalAuthMiddleware(VALID_TOKEN);
    });

    it.each([
      `Bearer ${VALID_TOKEN}`,
      `  Bearer ${VALID_TOKEN}`,
      `Bearer ${VALID_TOKEN}  `,
      `BEARER ${VALID_TOKEN}`,
      `bearer ${VALID_TOKEN}`,
      `BeArEr ${VALID_TOKEN}`,
    ])("calls next for valid credentials", (authHeader) => {
      const { req, res, next } = makeMocks({ authHeader });

      middleware(
        req as Request,
        res as unknown as Response,
        next as NextFunction,
      );

      expect(next).toHaveBeenCalledOnce();
      expect(res.status).not.toHaveBeenCalled();
      expect(res.json).not.toHaveBeenCalled();
    });

    it("responds 401 when the Authorization header is absent", () => {
      const { req, res, next } = makeMocks();

      middleware(
        req as Request,
        res as unknown as Response,
        next as NextFunction,
      );

      expect(res._status).toBe(401);
      expect(res._body).toEqual({
        statusCode: 401,
        message: "Unauthorized",
      });
      expect(res._headers["WWW-Authenticate"]).toBe("Bearer");
      expect(next).not.toHaveBeenCalled();
    });

    it("responds 401 for a wrong token", () => {
      const { req, res, next } = makeMocks({
        authHeader: "Bearer wrong-token-value",
      });

      middleware(
        req as Request,
        res as unknown as Response,
        next as NextFunction,
      );

      expect(res._status).toBe(401);
      expect(res._body).toEqual({
        statusCode: 401,
        message: "Unauthorized",
      });
      expect(res._headers["WWW-Authenticate"]).toBe("Bearer");
      expect(next).not.toHaveBeenCalled();
    });

    it.each([
      `Basic ${VALID_TOKEN}`,
      VALID_TOKEN,
      "Bearer",
      "Bearer ",
      `Bearer ${VALID_TOKEN} extra`,
      "",
    ])("responds 401 for malformed credentials", (authHeader) => {
      const { req, res, next } = makeMocks({ authHeader });

      middleware(
        req as Request,
        res as unknown as Response,
        next as NextFunction,
      );

      expect(res._status).toBe(401);
      expect(res._headers["WWW-Authenticate"]).toBe("Bearer");
      expect(next).not.toHaveBeenCalled();
    });

    it.each([
      [[`Bearer ${VALID_TOKEN}`]],
      [[`Bearer ${VALID_TOKEN}`, `Bearer ${VALID_TOKEN}`]],
    ])("responds 401 for multiple Authorization values", (authHeader) => {
      const { req, res, next } = makeMocks({ authHeader });

      middleware(
        req as Request,
        res as unknown as Response,
        next as NextFunction,
      );

      expect(res._status).toBe(401);
      expect(res._headers["WWW-Authenticate"]).toBe("Bearer");
      expect(next).not.toHaveBeenCalled();
    });
  });
});
