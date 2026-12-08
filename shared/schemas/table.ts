import { z } from 'zod'
import { LIMITS, jsonSizeBytes } from './limits'
import { idSchema, isoDateSchema, nameSchema } from './common'
import { elementSchema } from './element'

/** Versión actual del formato de tabla. Aumenta cada vez que cambia el formato. */
export const CURRENT_SCHEMA_VERSION = 1

export const tableSchema = z
  .object({
    id: idSchema,
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    name: nameSchema,
    /** True para la tabla rápida de la página de inicio. */
    isQuick: z.boolean().default(false),
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
    /** Eliminación lógica: permite deshacer y sincronizar la eliminación entre dispositivos. */
    deletedAt: isoDateSchema.nullable().default(null),
    elements: z.array(elementSchema).max(LIMITS.maxElementsPerTable).default([]),
  })
  .superRefine((table, ctx) => {
    const seen = new Set<string>()
    table.elements.forEach((element, index) => {
      if (seen.has(element.id)) {
        ctx.addIssue({ code: 'custom', path: ['elements', index, 'id'], message: 'duplicated element id' })
      }
      seen.add(element.id)
    })
  })

export type GameTable = z.infer<typeof tableSchema>

export type ParseTableResult = { success: true; data: GameTable } | { success: false; error: string }

/**
 * Valida como tabla un valor desconocido (por ejemplo, un archivo JSON analizado).
 * También rechaza las tablas que superan el límite de tamaño.
 * Los campos desconocidos se descartan.
 */
export function parseTable(input: unknown): ParseTableResult {
  const result = tableSchema.safeParse(input)
  if (!result.success) {
    return { success: false, error: z.prettifyError(result.error) }
  }
  if (jsonSizeBytes(result.data) > LIMITS.maxTableBytes) {
    return { success: false, error: 'The table is too big' }
  }
  return { success: true, data: result.data }
}
