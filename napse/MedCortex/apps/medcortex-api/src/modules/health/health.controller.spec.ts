import { beforeEach, describe, expect, test, vi } from "vitest";

import type { RedisCacheService } from "../cache/redis-cache.service.js";
import type { PostgresDatabase } from "../persistence/postgres/postgres.database.js";
import type { QueueService } from "../queues/queue.service.js";
import { HealthController } from "./health.controller.js";

vi.mock("../../logging/health.js", () => ({
  buildServiceHealthPayload: () => ({
    service: "medcortex-api",
    role: "api",
  }),
}));

vi.mock("../queues/queue.registry.js", () => ({
  getQueueRegistry: () => [
    {
      name: "test-queue",
      role: "worker",
      concurrency: 2,
    },
  ],
}));

vi.mock("../cache/redis-cache.service.js", () => ({
  RedisCacheService: class {},
}));

vi.mock("../queues/queue.service.js", () => ({
  QueueService: class {},
}));

vi.mock("../persistence/postgres/postgres.database.js", () => ({
  PostgresDatabase: class {},
}));

describe("HealthController", () => {
  let cacheMock: { ping: ReturnType<typeof vi.fn> };
  let queuesMock: { getQueuesStatus: ReturnType<typeof vi.fn> };
  let postgresMock: { ping: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    cacheMock = { ping: vi.fn() };
    queuesMock = { getQueuesStatus: vi.fn() };
    postgresMock = { ping: vi.fn() };
  });

  const createController = () =>
    new HealthController(
      cacheMock as unknown as RedisCacheService,
      queuesMock as unknown as QueueService,
      postgresMock as unknown as PostgresDatabase,
    );

  test("getHealth returns only the public liveness status", () => {
    expect(createController().getHealth()).toEqual({ status: "ok" });
  });

  test("getDiagnostics returns an aggregated healthy status", async () => {
    cacheMock.ping.mockResolvedValueOnce(undefined);
    postgresMock.ping.mockResolvedValueOnce(undefined);
    queuesMock.getQueuesStatus.mockResolvedValueOnce([]);

    const result = await createController().getDiagnostics();

    expect(result).toEqual({
      status: "ok",
      service: { service: "medcortex-api", role: "api" },
      components: {
        redis: { status: "ok" },
        postgres: { status: "ok" },
        queues: { status: "ok" },
        workers: { status: "ok" },
      },
    });
  });

  test("getDiagnostics degrades without exposing component errors", async () => {
    cacheMock.ping.mockRejectedValueOnce(new Error("secret-token-123"));
    postgresMock.ping.mockResolvedValueOnce(undefined);
    queuesMock.getQueuesStatus.mockResolvedValueOnce([]);

    const result = await createController().getDiagnostics();

    expect(result.status).toBe("degraded");
    expect(result.components).toEqual({
      redis: { status: "error" },
      postgres: { status: "ok" },
      queues: { status: "ok" },
      workers: { status: "ok" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("secret-token-123");
    expect(serialized).not.toContain("message");
    expect(serialized).not.toContain("stack");
  });
});
