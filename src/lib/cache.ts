import "server-only";

interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /** Atomic counter (never expires); returns the new value. */
  incr(key: string): Promise<number>;
  /** Current counter value (0 when unset). */
  count(key: string): Promise<number>;
}

/** Bounded in-memory LRU. Per server instance — fine for dev and small deployments. */
class MemoryStore implements Store {
  private map = new Map<string, { value: unknown; expires: number }>();
  private counters = new Map<string, number>();
  constructor(private max = 500) {}

  async incr(key: string): Promise<number> {
    const next = (this.counters.get(key) ?? 0) + 1;
    this.counters.set(key, next);
    return next;
  }

  async count(key: string): Promise<number> {
    return this.counters.get(key) ?? 0;
  }

  async get<T>(key: string): Promise<T | null> {
    const hit = this.map.get(key);
    if (!hit) return null;
    if (hit.expires < Date.now()) {
      this.map.delete(key);
      return null;
    }
    // refresh LRU position
    this.map.delete(key);
    this.map.set(key, hit);
    return hit.value as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.map.delete(key);
    this.map.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
    while (this.map.size > this.max) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
  }
}

/** Upstash Redis / Vercel KV via REST — no SDK needed. */
class RedisRestStore implements Store {
  constructor(private url: string, private token: string) {}

  private async command(cmd: unknown[]): Promise<unknown> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmd),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`cache ${res.status}`);
    return ((await res.json()) as { result: unknown }).result;
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const result = await this.command(["GET", key]);
      return typeof result === "string" ? (JSON.parse(result) as T) : null;
    } catch (err) {
      console.warn("[cache] get failed", err);
      return null;
    }
  }

  async incr(key: string): Promise<number> {
    try {
      return Number(await this.command(["INCR", key])) || 0;
    } catch (err) {
      console.warn("[cache] incr failed", err);
      return 0;
    }
  }

  async count(key: string): Promise<number> {
    try {
      return Number(await this.command(["GET", key])) || 0;
    } catch (err) {
      console.warn("[cache] count failed", err);
      return 0;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.command(["SET", key, JSON.stringify(value), "EX", Math.max(1, Math.round(ttlSeconds))]);
    } catch (err) {
      console.warn("[cache] set failed", err);
    }
  }
}

const g = globalThis as unknown as { __wrappedCache?: Store; __wrappedInflight?: Map<string, Promise<unknown>> };

function createStore(): Store {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? new RedisRestStore(url, token) : new MemoryStore();
}

export const cache: Store = (g.__wrappedCache ??= createStore());
const inflight = (g.__wrappedInflight ??= new Map());

/** get-or-compute with in-flight de-duplication (concurrent requests share one GitHub fetch). */
export async function cached<T>(key: string, ttlSeconds: number, compute: () => Promise<T>): Promise<T> {
  const hit = await cache.get<T>(key);
  if (hit !== null) return hit;
  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) return pending;
  const p = (async () => {
    try {
      const value = await compute();
      await cache.set(key, value, ttlSeconds);
      return value;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}
