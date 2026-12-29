import { Redis } from "ioredis";

export interface ConsumeResult {
  blocked: boolean;
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  consume(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<ConsumeResult>;
}

interface MemoryEntry {
  count: number;
  expiresAt: number;
}

export interface MemoryRateLimitStoreOptions {
  maxKeys?: number;
  clock?: () => number;
  pruneEveryOperations?: number;
}

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly maxKeys: number;
  private readonly clock: () => number;
  private readonly store = new Map<string, MemoryEntry>();
  private readonly pruneEveryOperations: number;
  private operationCounter = 0;

  constructor(options: MemoryRateLimitStoreOptions = {}) {
    const {
      maxKeys = 10_000,
      clock = () => Date.now(),
      pruneEveryOperations = 256,
    } = options;
    if (maxKeys < 1) throw new RangeError("maxKeys must be >= 1");
    if (pruneEveryOperations < 1) {
      throw new RangeError("pruneEveryOperations must be >= 1");
    }
    this.maxKeys = maxKeys;
    this.clock = clock;
    this.pruneEveryOperations = pruneEveryOperations;
  }

  get size(): number {
    return this.store.size;
  }

  reset(): void {
    this.store.clear();
    this.operationCounter = 0;
  }

  async consume(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<ConsumeResult> {
    const nowMs = this.clock();
    const nowSec = nowMs / 1000;

    this.operationCounter += 1;
    if (this.operationCounter >= this.pruneEveryOperations) {
      this.evictExpired(nowMs);
      this.operationCounter = 0;
    }

    const existing = this.store.get(key);

    if (existing && existing.expiresAt > nowMs) {
      existing.count += 1;
      const blocked = existing.count > limit;
      const retryAfterSeconds = blocked
        ? Math.ceil(existing.expiresAt / 1000 - nowSec)
        : 0;
      return { blocked, retryAfterSeconds };
    }

    if (!existing && this.store.size >= this.maxKeys) {
      this.evictExpired(nowMs);
      this.operationCounter = 0;
      if (this.store.size >= this.maxKeys) {
        this.evictOldest();
      }
    }

    const expiresAt = nowMs + windowSeconds * 1000;
    this.store.set(key, { count: 1, expiresAt });

    const blocked = 1 > limit;
    const retryAfterSeconds = blocked ? windowSeconds : 0;
    return { blocked, retryAfterSeconds };
  }

  private evictExpired(nowMs: number): void {
    for (const [key, value] of this.store) {
      if (value.expiresAt <= nowMs) {
        this.store.delete(key);
      }
    }
  }

  private evictOldest(): void {
    const firstKey = this.store.keys().next().value as string | undefined;
    if (firstKey !== undefined) {
      this.store.delete(firstKey);
    }
  }
}

const LUA_SCRIPT = `
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local count = redis.call('INCR', key)
if count == 1 then
  redis.call('EXPIRE', key, window)
end
local ttl = redis.call('TTL', key)
return {count, ttl}
`;

export class RedisRateLimitStore implements RateLimitStore {
  private readonly prefix: string;
  private connectPromise: Promise<Redis> | null = null;

  constructor(private readonly redisUrl: string, prefix: string) {
    this.prefix = prefix.endsWith(":") ? prefix : `${prefix}:`;
  }

  private getClient(): Promise<Redis> {
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = new Promise<Redis>((resolve, reject) => {
      const redis = new Redis(this.redisUrl, {
        lazyConnect: true,
        enableReadyCheck: true,
      });

      redis.on("error", () => {
        // Store failures are reported by the middleware without raw identifiers.
      });

      redis
        .connect()
        .then(() => resolve(redis))
        .catch((error: unknown) => {
          this.connectPromise = null;
          redis.disconnect(false);
          reject(error);
        });
    });

    return this.connectPromise;
  }

  async consume(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<ConsumeResult> {
    const redis = await this.getClient();
    const result = (await redis.eval(
      LUA_SCRIPT,
      1,
      `${this.prefix}${key}`,
      String(limit),
      String(windowSeconds)
    )) as [number, number];

    const [count, ttl] = result;
    const blocked = count > limit;
    const retryAfterSeconds = blocked ? (ttl >= 0 ? ttl : windowSeconds) : 0;

    return { blocked, retryAfterSeconds };
  }
}
