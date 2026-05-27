const cache = new Map<string, { data: any; expiry: number }>();

export const appCache = {
  get(key: string) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) { cache.delete(key); return null; }
    return entry.data;
  },

  set(key: string, data: any, ttlSeconds = 60) {
    cache.set(key, { data, expiry: Date.now() + ttlSeconds * 1000 });
  },

  invalidate(pattern: string) {
    for (const key of cache.keys()) {
      if (key.includes(pattern)) cache.delete(key);
    }
  },
};
