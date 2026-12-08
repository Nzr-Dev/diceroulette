import { z } from 'zod'
import { LIMITS } from './limits'

/** UUID generado en el dispositivo (crypto.randomUUID). */
export const idSchema = z.uuid()

/** Fecha como cadena ISO 8601 en UTC, por ejemplo 2026-11-19T20:00:00.000Z. */
export const isoDateSchema = z.iso.datetime()

/** Los colores se guardan como #RRGGBB. Nunca son texto libre, así que no se puede inyectar nada en CSS. */
export const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Expected a color like #RRGGBB')

export const nameSchema = z.string().trim().min(1).max(LIMITS.maxNameLength)
export const labelSchema = z.string().max(LIMITS.maxNameLength)
export const iconSchema = z.string().max(LIMITS.maxIconLength)
export const emojiSchema = z.string().max(LIMITS.maxEmojiLength)

/**
 * Las siluetas son SVG, pero solo se guardan sus parámetros (forma, color, borde),
 * nunca el código SVG. La aplicación dibuja el SVG, así que un archivo importado no puede contener scripts.
 */
export const SHAPES = ['square', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'octagon'] as const

export const appearanceSchema = z.object({
  shape: z.enum(SHAPES).default('square'),
  color: colorSchema.optional(),
  borderColor: colorSchema.optional(),
  /** Color del texto. Si no se indica, se elige negro o blanco según el contraste con el fondo. */
  textColor: colorSchema.optional(),
  /** Grosor del borde en píxeles. */
  borderWidth: z.number().min(0).max(8).default(2),
})

/** Resultado como entero (redondeado hacia arriba o abajo) o decimal con entre 1 y 4 decimales. */
export const numberFormatSchema = z.object({
  mode: z.enum(['integer', 'decimal']).default('integer'),
  /** Solo se usa en modo entero. */
  rounding: z.enum(['up', 'down']).default('down'),
  /** Solo se usa en modo decimal. */
  decimals: z.int().min(1).max(4).default(2),
})

export type Shape = (typeof SHAPES)[number]
