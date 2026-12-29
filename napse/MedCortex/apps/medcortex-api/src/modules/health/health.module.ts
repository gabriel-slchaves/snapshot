import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { createOperationalAuthMiddleware } from "../../common/http/operational-auth.js";
import { config } from "../../config.js";
import { CacheModule } from "../cache/cache.module.js";
import { QueueModule } from "../queues/queue.module.js";
import { PostgresModule } from "../persistence/postgres/postgres.module.js";
import { HealthController } from "./health.controller.js";

@Module({
  imports: [CacheModule, QueueModule, PostgresModule],
  controllers: [HealthController],
})
export class HealthModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(createOperationalAuthMiddleware(config.opsDiagnosticsToken))
      .forRoutes(
        { path: "health/redis", method: RequestMethod.ALL },
        { path: "health/postgres", method: RequestMethod.ALL },
        { path: "health/queues", method: RequestMethod.ALL },
        { path: "health/workers", method: RequestMethod.ALL },
        { path: "health/diagnostics", method: RequestMethod.ALL },
      );
  }
}
