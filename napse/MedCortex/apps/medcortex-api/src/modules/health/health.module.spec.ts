import type { MiddlewareConsumer } from "@nestjs/common";
import { RequestMethod } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  middleware: vi.fn(),
  middlewareFactory: vi.fn(),
  forRoutes: vi.fn(),
}));

vi.mock("../../config.js", () => ({
  config: {
    opsDiagnosticsToken: "configured-operational-token",
  },
}));

vi.mock("../../common/http/operational-auth.js", () => ({
  createOperationalAuthMiddleware: mocks.middlewareFactory,
}));

vi.mock("../cache/cache.module.js", () => ({
  CacheModule: class {},
}));

vi.mock("../queues/queue.module.js", () => ({
  QueueModule: class {},
}));

vi.mock("../persistence/postgres/postgres.module.js", () => ({
  PostgresModule: class {},
}));

vi.mock("./health.controller.js", () => ({
  HealthController: class {},
}));

import { createOperationalAuthMiddleware } from "../../common/http/operational-auth.js";
import { HealthModule } from "./health.module.js";

describe("HealthModule", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.middlewareFactory.mockReturnValue(mocks.middleware);
  });

  it("protects every detailed health route with the operational token", () => {
    const apply = vi.fn().mockReturnValue({ forRoutes: mocks.forRoutes });
    const consumer = { apply } as unknown as MiddlewareConsumer;

    new HealthModule().configure(consumer);

    expect(createOperationalAuthMiddleware).toHaveBeenCalledWith(
      "configured-operational-token",
    );
    expect(apply).toHaveBeenCalledWith(mocks.middleware);
    expect(mocks.forRoutes).toHaveBeenCalledWith(
      { path: "health/redis", method: RequestMethod.ALL },
      { path: "health/postgres", method: RequestMethod.ALL },
      { path: "health/queues", method: RequestMethod.ALL },
      { path: "health/workers", method: RequestMethod.ALL },
      { path: "health/diagnostics", method: RequestMethod.ALL },
    );
  });
});
