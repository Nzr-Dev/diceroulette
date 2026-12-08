import type { z } from 'zod'
import type { numberFormatSchema } from '../schemas'

type NumberFormat = z.infer<typeof numberFormatSchema>

/**
 * Redondea un resultado según la opción del usuario: entero (hacia arriba o abajo) o decimal (de 1 a 4 decimales).
 * El redondeo se realiza una sola vez, al final, porque en JavaScript 0.1 + 0.2 es 0.30000000000000004.
 * En modo decimal, los medios se redondean hacia +infinito (2.5 -> 3, -2.5 -> -2).
 */
export function roundResult(value: number, format: NumberFormat): number {
  if (format.mode === 'integer') {
    return normalizeZero(format.rounding === 'up' ? Math.ceil(value) : Math.floor(value))
  }
  const factor = 10 ** format.decimals
  return normalizeZero(Math.round((value + Number.EPSILON) * factor) / factor)
}

/** Evita -0, que se mostraría como «-0». */
export function normalizeZero(value: number): number {
  return value === 0 ? 0 : value
}
