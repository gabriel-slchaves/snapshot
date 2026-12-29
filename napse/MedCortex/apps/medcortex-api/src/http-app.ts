import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { NestFactory } from "@nestjs/core";
import pino from "pino";
import { AppModule } from "./app.module.js";
import { config } from "./config.js";
import { HttpErrorFilter } from "./common/http/http-error.filter.js";
import { noStoreMiddleware } from "./common/http/no-store.middleware.js";
import { requestIdMiddleware } from "./common/http/request-id.middleware.js";
import { createRateLimitMiddleware } from "./common/http/rate-limit.middleware.js";
import { createSecurityHeadersMiddleware } from "./common/http/security-headers.js";
import { ResponseEnvelopeInterceptor } from "./common/http/response-envelope.interceptor.js";
import {
  CORTEXOS_API_ROLE,
  CORTEXOS_API_SERVICE_NAME,
} from "./service-identity.js";

function buildAllowedCorsOrigins() {
  const origins = new Set<string>();

  for (const origin of [
    config.publicLandingOrigin,
    config.publicAppOrigin,
    config.publicWaOrigin,
  ]) {
    if (origin) origins.add(origin);
  }

  if (config.appEnvironment === "local") {
    origins.add("https://localhost:3000");
    origins.add("http://localhost:3000");
    origins.add("https://app.localhost:3000");
    origins.add("http://app.localhost:3000");
  }

  return origins;
}

function configureHttpApp(app: INestApplication, logger: pino.Logger) {
  const allowedCorsOrigins = buildAllowedCorsOrigins();
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set("trust proxy", config.trustedProxyHops);

  app.enableCors({
    origin(
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void
    ) {
      if (!origin || allowedCorsOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed by CortexOS API CORS policy."));
    },
    allowedHeaders:
      "Content-Type, Authorization, X-CSRF-Token, X-Bootstrap-Token, X-Hub-Signature-256, X-Hub-Signature",
    methods: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    credentials: true,
  });
  app.use(requestIdMiddleware);
  app.use(createSecurityHeadersMiddleware(config.appEnvironment === "local"));
  app.use(
    createRateLimitMiddleware({
      onAudit(event) {
        const fields = {
          event: event.type,
          dimension: event.dimension,
          category: event.category,
          hash: event.hash,
          path: event.path,
          method: event.method,
        };

        if (event.type === "rate_limit_blocked") {
          logger.warn(fields, "Rate limit blocked");
        } else {
          logger.error(fields, "Rate limit store error");
        }
      },
    })
  );
  app.use(noStoreMiddleware);
  app.useGlobalFilters(new HttpErrorFilter(logger));
  app.useGlobalInterceptors(
    new ResponseEnvelopeInterceptor(app.get(Reflector))
  );
}

export async function createHttpApp() {
  const logger = pino({ level: config.logLevel });
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  configureHttpApp(app, logger);

  return { app, logger };
}

export async function startHttpServer() {
  const { app, logger } = await createHttpApp();

  await app.listen(config.port);
  logger.info(
    {
      port: config.port,
      environment: config.appEnvironment,
      service: CORTEXOS_API_SERVICE_NAME,
      role: CORTEXOS_API_ROLE,
      framework: "nestjs",
    },
    "CortexOS API listening"
  );
}
