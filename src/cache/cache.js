/** Redis when REDIS_URL is set; an in-process TTL cache otherwise (local dev + tests). */
export class AnswerCache {
  constructor({ redisUrl = process.env.REDIS_URL, ttlSeconds = 300 } = {}) {
    this.redisUrl = redisUrl; this.ttl = ttlSeconds; this.memory = new Map(); this.client = null; this.mode = "memory";
  }
  async connect() {
    if (!this.redisUrl) return this.mode;
    try {
      const { createClient } = await import("redis");
      this.client = createClient({ url: this.redisUrl, socket: { connectTimeout: 1500, reconnectStrategy: false } });
      this.client.on("error", () => {});
      await this.client.connect(); this.mode = "redis";
    } catch { this.client = null; this.mode = "memory"; }
    return this.mode;
  }
  key(query) { return `support-agent:${query.toLowerCase().trim().replace(/\s+/g, " ")}`; }
  async get(query) {
    const key = this.key(query);
    if (this.client?.isOpen) { try { const v = await this.client.get(key); return v ? JSON.parse(v) : null; } catch { /* fall through */ } }
    const hit = this.memory.get(key);
    if (!hit || hit.expires < Date.now()) { this.memory.delete(key); return null; }
    return hit.value;
  }
  async set(query, value) {
    const key = this.key(query);
    if (this.client?.isOpen) { try { await this.client.set(key, JSON.stringify(value), { EX: this.ttl }); return; } catch { /* fall through */ } }
    this.memory.set(key, { value, expires: Date.now() + this.ttl * 1000 });
  }
  async close() { try { await this.client?.quit(); } catch {} }
}
