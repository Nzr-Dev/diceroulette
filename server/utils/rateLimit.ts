/**
 * Very small rate limiter: at most `limit` requests per `windowMs` for each key (the user id).
 * It lives in the memory of one server instance, so on serverless hosting it is a brake against
 * accidents and loops, not a shield against a determined attacker (that would need a shared store).
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return {
    /** True when the request is allowed (and counted). */
    allow(key: string): boolean {
      const t = now()
      const recent = (hits.get(key) ?? []).filter((time) => t - time < windowMs)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return false
      }
      recent.push(t)
      hits.set(key, recent)
      // Forget keys that went quiet, so the map cannot grow forever.
      if (hits.size > 5000) {
        for (const [k, times] of hits) if (times.every((time) => t - time >= windowMs)) hits.delete(k)
      }
      return true
    },
  }
}
