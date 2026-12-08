import type { Rng } from '../../../shared/engine'

/** Rng que devuelve los números indicados en orden (y repite el último). Para int(), el valor se toma módulo maxExclusive. */
export function fixedRng(values: number[], floats: number[] = [0]): Rng {
  let i = 0
  let f = 0
  return {
    int(max) {
      const v = values[Math.min(i++, values.length - 1)] ?? 0
      return v % max
    },
    float() {
      return floats[Math.min(f++, floats.length - 1)] ?? 0
    },
  }
}

/** Generador determinista pequeño (mulberry32) para pruebas que necesitan muchas tiradas. */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { int: (max) => Math.floor(next() * max), float: next }
}
