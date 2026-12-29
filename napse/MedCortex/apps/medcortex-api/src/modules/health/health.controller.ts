import { Controller, Get, Inject } from "@nestjs/common";
import { buildServiceHealthPayload } from "../../logging/health.js";
import { RedisCacheService } from "../cache/redis-cache.service.js";
import { INTEGRATION_QUEUE_NAMES } from "../queues/queue.names.js";
import { getQueueRegistry } from "../queues/queue.registry.js";
import { QueueService } from "../queues/queue.service.js";
import { PostgresDatabase } from "../persistence/postgres/postgres.database.js";

@Controller("health")
export class HealthController {
  constructor(
    @Inject(RedisCacheService)
    private readonly cache: RedisCacheService,
    @Inject(QueueService)
    private readonly queues: QueueService,
    @Inject(PostgresDatabase)
    private readonly postgres: PostgresDatabase
  ) {}

  @Get()
  getHealth() {
    return { status: "ok" };
  }

  @Get("redis")
  getRedisHealth() {
    return this.cache.ping();
  }

  @Get("postgres")
  getPostgresHealth() {
    return this.postgres.ping();
  }

  @Get("queues")
  async getQueuesHealth() {
    return {
      registry: getQueueRegistry(),
      queues: await this.queues.getQueuesStatus(INTEGRATION_QUEUE_NAMES),
    };
  }

  @Get("workers")
  getWorkersHealth() {
    return {
      role: "expected",
      queues: getQueueRegistry().map((queue) => ({
        queueName: queue.name,
        workerRole: queue.role,
        concurrency: queue.concurrency,
      })),
    };
  }

  @Get("diagnostics")
  async getDiagnostics() {
    const check = async (
      operation: () => Promise<unknown>,
    ): Promise<{ status: "ok" | "error" }> => {
      try {
        await operation();
        return { status: "ok" };
      } catch {
        return { status: "error" };
      }
    };

    const [redis, postgres, queues, workers] = await Promise.all([
      check(() => this.cache.ping()),
      check(() => this.postgres.ping()),
      check(() => this.queues.getQueuesStatus(INTEGRATION_QUEUE_NAMES)),
      check(() => Promise.resolve(this.getWorkersHealth())),
    ]);
    const components = { redis, postgres, queues, workers };
    const allComponentsAreHealthy = Object.values(components).every(
      (component) => component.status === "ok",
    );

    return {
      status: allComponentsAreHealthy ? "ok" : "degraded",
      service: buildServiceHealthPayload(),
      components,
    };
  }
}
