/**
 * Fuente de aleatoriedad. El motor nunca llama a Math.random: solicita un Rng,
 * y el predeterminado usa crypto.getRandomValues. Las pruebas proporcionan un Rng fijo.
 */
export interface Rng {
  /** Número entero desde 0 hasta maxExclusive - 1, con la misma probabilidad para todos los valores. */
  int(maxExclusive: number): number
  /** Número desde 0 (incluido) hasta 1 (excluido). */
  float(): number
}

const UINT32_RANGE = 0x1_0000_0000

function randomUint32(): number {
  const buffer = new Uint32Array(1)
  globalThis.crypto.getRandomValues(buffer)
  return buffer[0] as number
}

export const cryptoRng: Rng = {
  int(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > UINT32_RANGE) {
      throw new RangeError(`maxExclusive must be an integer between 1 and 2^32, got ${maxExclusive}`)
    }
    // Muestreo por rechazo: descarta los números que harían que algunos resultados fueran más probables.
    const limit = UINT32_RANGE - (UINT32_RANGE % maxExclusive)
    let value = randomUint32()
    while (value >= limit) value = randomUint32()
    return value % maxExclusive
  },
  float() {
    // 53 bits aleatorios, la precisión de un double.
    const high = randomUint32() >>> 5
    const low = randomUint32() >>> 6
    return (high * 67_108_864 + low) / 9_007_199_254_740_992
  },
}
