import type { RequestHandler } from "express";
import helmet from "helmet";

const PERMISSIONS_POLICY =
  "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), clipboard-read=(), clipboard-write=(self)";

export function createSecurityHeadersMiddleware(
  isLocal: boolean
): RequestHandler {
  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "no-referrer" },
    noSniff: true,
    hsts: isLocal
      ? false
      : {
          maxAge: 31_536_000,
          includeSubDomains: true,
          preload: false,
        },
    crossOriginEmbedderPolicy: false,
  });

  return (request, response, next) => {
    helmetMiddleware(request, response, error => {
      if (error) {
        next(error);
        return;
      }

      response.setHeader("Permissions-Policy", PERMISSIONS_POLICY);
      next();
    });
  };
}
