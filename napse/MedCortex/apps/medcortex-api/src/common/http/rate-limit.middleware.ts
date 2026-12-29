import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { config } from "../../config.js";
import {
  MemoryRateLimitStore,
  RedisRateLimitStore,
  type ConsumeResult,
  type RateLimitStore,
} from "./rate-limit.store.js";

export type AuditEvent =
  | {
      type: "rate_limit_blocked";
      dimension: "ip" | "subject";
      category: string;
      hash: string;
      path: string;
      method: string;
    }
  | {
      type: "rate_limit_store_error";
      dimension: "ip" | "subject";
      category: string;
      hash: string;
      path: string;
      method: string;
    };

export type RateLimitAuditCallback = (event: AuditEvent) => void;

export interface RateLimitSettings {
  windowSeconds: number;
  loginIpLimit: number;
  loginSubjectLimit: number;
  bootstrapIpLimit: number;
  bootstrapSubjectLimit: number;
  passwordResetIpLimit: number;
  passwordResetSubjectLimit: number;
  invitationIpLimit: number;
  invitationSubjectLimit: number;
  providerIpLimit: number;
  whatsappIpLimit: number;
}

export interface RateLimitMiddlewareOptions {
  settings?: Partial<RateLimitSettings>;
  store?: RateLimitStore;
  isLocal?: boolean;
  onAudit?: RateLimitAuditCallback;
}

function defaultSettings(): RateLimitSettings {
  return {
    windowSeconds: config.rateLimitWindowSeconds,
    loginIpLimit: config.rateLimitLoginIp,
    loginSubjectLimit: config.rateLimitLoginAccount,
    bootstrapIpLimit: config.rateLimitBootstrapIp,
    bootstrapSubjectLimit: config.rateLimitBootstrapAccount,
    passwordResetIpLimit: config.rateLimitResetIp,
    passwordResetSubjectLimit: config.rateLimitResetAccount,
    invitationIpLimit: config.rateLimitInvitationIp,
    invitationSubjectLimit: config.rateLimitInvitationAccount,
    providerIpLimit: config.rateLimitProviderIp,
    whatsappIpLimit: config.rateLimitProviderIp,
  };
}

let defaultStore: RateLimitStore | undefined;
let defaultMemoryStore: MemoryRateLimitStore | undefined;

function getDefaultStore(): RateLimitStore {
  if (defaultStore) return defaultStore;

  if (config.redisUrl) {
    defaultStore = new RedisRateLimitStore(
      config.redisUrl,
      `rl:${config.appEnvironment}`
    );
    return defaultStore;
  }

  defaultMemoryStore = new MemoryRateLimitStore();
  defaultStore = defaultMemoryStore;
  return defaultStore;
}

function hashKey(prefix: string, value: string): string {
  return `${prefix}:${createHash("sha256")
    .update(`${prefix}:${value}`)
    .digest("hex")}`;
}

function extractSubject(request: Request): string | undefined {
  const body = request.body as Record<string, unknown> | undefined;
  if (!body) return undefined;

  if (typeof body.email === "string" && body.email.trim()) {
    return body.email.trim().toLowerCase();
  }

  if (typeof body.token === "string" && body.token.trim()) {
    return body.token.trim();
  }

  return undefined;
}

type Category =
  | "login"
  | "bootstrap"
  | "password-reset"
  | "invitation"
  | "provider"
  | "whatsapp";

type RouteMatch = {
  category: Category;
  hasSubject: boolean;
};

const EXACT_AUTH_PATHS: ReadonlyMap<string, Category> = new Map([
  ["/auth/login", "login"],
  ["/auth/bootstrap", "bootstrap"],
  ["/auth/password-reset/request", "password-reset"],
  ["/auth/password-reset/confirm", "password-reset"],
  ["/auth/invitations", "invitation"],
  ["/auth/invitations/accept", "invitation"],
]);

function matchRoute(request: Request): RouteMatch | undefined {
  if (request.method.toUpperCase() === "OPTIONS") return undefined;

  const path = request.path.replace(/\/+$/, "");

  if (path.startsWith("/webhooks/") || path.startsWith("/integrations/")) {
    return { category: "provider", hasSubject: false };
  }

  if (path.startsWith("/whatsapp/")) {
    return { category: "whatsapp", hasSubject: false };
  }

  const authCategory = EXACT_AUTH_PATHS.get(path);
  return authCategory
    ? { category: authCategory, hasSubject: true }
    : undefined;
}

type BucketConfig = {
  ipLimit: number;
  subjectLimit: number;
};

function bucketsFor(
  category: Category,
  settings: RateLimitSettings
): BucketConfig {
  switch (category) {
    case "login":
      return {
        ipLimit: settings.loginIpLimit,
        subjectLimit: settings.loginSubjectLimit,
      };
    case "bootstrap":
      return {
        ipLimit: settings.bootstrapIpLimit,
        subjectLimit: settings.bootstrapSubjectLimit,
      };
    case "password-reset":
      return {
        ipLimit: settings.passwordResetIpLimit,
        subjectLimit: settings.passwordResetSubjectLimit,
      };
    case "invitation":
      return {
        ipLimit: settings.invitationIpLimit,
        subjectLimit: settings.invitationSubjectLimit,
      };
    case "provider":
      return { ipLimit: settings.providerIpLimit, subjectLimit: 0 };
    case "whatsapp":
      return { ipLimit: settings.whatsappIpLimit, subjectLimit: 0 };
  }
}

function sendTooMany(response: Response, retryAfter: number): void {
  response.setHeader("Retry-After", String(Math.max(1, retryAfter)));
  response.status(429).json({
    ok: false,
    error: {
      code: "rate_limited",
      message: "Muitas tentativas. Tente novamente mais tarde.",
    },
  });
}

export function createRateLimitMiddleware(
  options: RateLimitMiddlewareOptions = {}
) {
  const settings = { ...defaultSettings(), ...options.settings };
  const store = options.store ?? getDefaultStore();
  const isLocal = options.isLocal ?? config.appEnvironment === "local";
  const onAudit = options.onAudit ?? (() => undefined);

  return async function rateLimitMiddlewareHandler(
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> {
    const match = matchRoute(request);
    if (!match) {
      next();
      return;
    }

    const { category, hasSubject } = match;
    const buckets = bucketsFor(category, settings);
    const ipHash = hashKey(
      `ip:${category}`,
      request.ip || request.socket?.remoteAddress || "unknown"
    );
    const subject = hasSubject ? extractSubject(request) : undefined;
    const subjectHash = subject
      ? hashKey(`subject:${category}`, subject)
      : undefined;
    const path = request.path;
    const method = request.method;

    let ipResult: ConsumeResult = {
      blocked: false,
      retryAfterSeconds: 0,
    };
    let subjectResult: ConsumeResult = {
      blocked: false,
      retryAfterSeconds: 0,
    };

    try {
      const consumptions: Array<Promise<ConsumeResult>> = [];
      const dimensions: Array<"ip" | "subject"> = [];

      if (buckets.ipLimit > 0) {
        consumptions.push(
          store.consume(ipHash, buckets.ipLimit, settings.windowSeconds)
        );
        dimensions.push("ip");
      }

      if (subjectHash && buckets.subjectLimit > 0) {
        consumptions.push(
          store.consume(
            subjectHash,
            buckets.subjectLimit,
            settings.windowSeconds
          )
        );
        dimensions.push("subject");
      }

      const results = await Promise.all(consumptions);
      for (let index = 0; index < results.length; index += 1) {
        if (dimensions[index] === "ip") ipResult = results[index];
        if (dimensions[index] === "subject") subjectResult = results[index];
      }
    } catch {
      onAudit({
        type: "rate_limit_store_error",
        dimension: "ip",
        category,
        hash: ipHash,
        path,
        method,
      });

      if (isLocal) {
        next();
      } else {
        sendTooMany(response, settings.windowSeconds);
      }
      return;
    }

    if (ipResult.blocked) {
      onAudit({
        type: "rate_limit_blocked",
        dimension: "ip",
        category,
        hash: ipHash,
        path,
        method,
      });
    }

    if (subjectResult.blocked && subjectHash) {
      onAudit({
        type: "rate_limit_blocked",
        dimension: "subject",
        category,
        hash: subjectHash,
        path,
        method,
      });
    }

    if (!ipResult.blocked && !subjectResult.blocked) {
      next();
      return;
    }

    sendTooMany(
      response,
      Math.max(
        ipResult.blocked ? ipResult.retryAfterSeconds : 0,
        subjectResult.blocked ? subjectResult.retryAfterSeconds : 0
      )
    );
  };
}

export const rateLimitMiddleware = createRateLimitMiddleware();

export function resetRateLimitBucketsForTests(): void {
  defaultMemoryStore?.reset();
}
