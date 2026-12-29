import "reflect-metadata";
import { NestFactory, Reflector } from "@nestjs/core";
import pino from "pino";
import { AppModule } from "./app.module.js";
import { config } from "./config.js";
import { HttpErrorFilter } from "./common/http/http-error.filter.js";
import { noStoreMiddleware } from "./common/http/no-store.middleware.js";
import { requestIdMiddleware } from "./common/http/request-id.middleware.js";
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

async function bootstrap() {
  const logger = pino({ level: config.logLevel });
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });
  const allowedCorsOrigins = buildAllowedCorsOrigins();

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
  app.use(noStoreMiddleware);
  app.useGlobalFilters(new HttpErrorFilter(logger));
  app.useGlobalInterceptors(
    new ResponseEnvelopeInterceptor(app.get(Reflector))
  );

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

void bootstrap();
