import type { NextFunction, Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSecurityHeadersMiddleware } from "./security-headers.js";

function makeMocks() {
  const headers: Record<string, string> = {};
  const request = {} as Request;
  const response = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    removeHeader(name: string) {
      delete headers[name.toLowerCase()];
    },
  } as unknown as Response;
  const next: NextFunction = vi.fn();
  return { request, response, headers, next };
}

async function applyMiddleware(isLocal: boolean) {
  const { request, response, headers, next } = makeMocks();
  const middleware = createSecurityHeadersMiddleware(isLocal);

  await new Promise<void>((resolve, reject) => {
    middleware(request, response, error => {
      (next as ReturnType<typeof vi.fn>)();
      if (error) reject(error as Error);
      else resolve();
    });
  });

  return { headers, next };
}

describe("createSecurityHeadersMiddleware", () => {
  describe("outside local", () => {
    let headers: Record<string, string>;
    let next: NextFunction;

    beforeEach(async () => {
      ({ headers, next } = await applyMiddleware(false));
    });

    it("sets API CSP, frame, referrer, content type and permissions policies", () => {
      expect(next).toHaveBeenCalledOnce();
      expect(headers["content-security-policy"]).toMatch(/default-src 'none'/);
      expect(headers["content-security-policy"]).toMatch(/base-uri 'none'/);
      expect(headers["content-security-policy"]).toMatch(
        /frame-ancestors 'none'/
      );
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe("no-referrer");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["permissions-policy"]).toBe(
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), clipboard-read=(), clipboard-write=(self)"
      );
    });

    it("sets HSTS without preload", () => {
      expect(headers["strict-transport-security"]).toMatch(
        /max-age=31536000/
      );
      expect(headers["strict-transport-security"]).toMatch(
        /includeSubDomains/
      );
      expect(headers["strict-transport-security"]).not.toMatch(/preload/);
    });
  });

  describe("local", () => {
    let headers: Record<string, string>;

    beforeEach(async () => {
      ({ headers } = await applyMiddleware(true));
    });

    it("keeps the security policies but omits HSTS", () => {
      expect(headers["strict-transport-security"]).toBeUndefined();
      expect(headers["content-security-policy"]).toMatch(/default-src 'none'/);
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe("no-referrer");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["permissions-policy"]).toContain("camera=()");
    });
  });
});
