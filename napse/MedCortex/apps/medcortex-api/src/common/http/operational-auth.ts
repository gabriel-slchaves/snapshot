import { createHash, timingSafeEqual } from "crypto";
import type { RequestHandler, Request, Response, NextFunction } from "express";

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function parseBearer(req: Request): string | null {
  const raw = req.headers["authorization"];
  if (Array.isArray(raw)) return null;
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  const match = /^[Bb][Ee][Aa][Rr][Ee][Rr]\s+(\S+)\s*$/.exec(trimmed);
  if (!match) return null;
  const token = match[1];
  return token || null;
}

function sendJson(
  res: Response,
  statusCode: number,
  body: Record<string, unknown>,
): void {
  res.status(statusCode).json(body);
}

export function createOperationalAuthMiddleware(
  expectedToken?: string,
): RequestHandler {
  const tokenConfigured =
    typeof expectedToken === "string" && expectedToken.trim().length > 0;

  return function operationalAuthMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    if (!tokenConfigured) {
      sendJson(res, 503, {
        statusCode: 503,
        message: "Operational diagnostics unavailable",
      });
      return;
    }

    const provided = parseBearer(req);
    if (provided === null) {
      res.setHeader("WWW-Authenticate", "Bearer");
      sendJson(res, 401, { statusCode: 401, message: "Unauthorized" });
      return;
    }

    const expectedBuf = sha256Buffer(expectedToken as string);
    const providedBuf = sha256Buffer(provided);
    const match = timingSafeEqual(expectedBuf, providedBuf);
    if (!match) {
      res.setHeader("WWW-Authenticate", "Bearer");
      sendJson(res, 401, { statusCode: 401, message: "Unauthorized" });
      return;
    }

    next();
  };
}
