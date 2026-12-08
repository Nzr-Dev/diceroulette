/**
 * Limitador de solicitudes muy sencillo: como máximo `limit` solicitudes por `windowMs` para cada clave (el identificador de usuario).
 * Vive en la memoria de una instancia del servidor, así que en un alojamiento sin servidor sirve para frenar
 * accidentes y bucles, no para protegerse de un atacante decidido (para eso haría falta un almacenamiento compartido).
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return {
    /** Indica si la solicitud está permitida (y contabilizada). */
    allow(key: string): boolean {
      const t = now()
      const recent = (hits.get(key) ?? []).filter((time) => t - time < windowMs)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return false
      }
      recent.push(t)
      hits.set(key, recent)
      // Olvida las claves inactivas para que el mapa no crezca indefinidamente.
      if (hits.size > 5000) {
        for (const [k, times] of hits) if (times.every((time) => t - time >= windowMs)) hits.delete(k)
      }
      return true
    },
  }
}
