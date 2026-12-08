import { z } from 'zod'
import { LIMITS } from './limits'
import { idSchema, isoDateSchema, nameSchema } from './common'
import { lastRollSchema } from './dice'
import { wheelResultSchema } from './wheel'

const common = {
  tableId: idSchema,
  at: isoDateSchema,
  /** Texto libre, sin perfiles de jugadores: lo que haya escrito el usuario. */
  player: nameSchema.optional(),
}

const elementInfo = {
  elementId: idSchema,
  /** Nombre del elemento en el momento de la tirada. */
  elementName: nameSchema,
}

/** Un elemento dentro de una acción «tirar todo». */
export const rolledItemSchema = z.discriminatedUnion('kind', [
  z.object({ ...elementInfo, kind: z.literal('dice'), roll: lastRollSchema }),
  z.object({ ...elementInfo, kind: z.literal('wheel'), result: wheelResultSchema }),
])

/**
 * Una línea del historial. El historial solo está en el dispositivo, en su propio
 * almacenamiento local, fuera del JSON de la tabla (por lo que nunca se exporta ni se sincroniza).
 * «Tirar todo» ocupa UNA línea con todos los resultados, así que cuenta una sola vez para el límite.
 */
export const historyEntrySchema = z.discriminatedUnion('kind', [
  z.object({ ...common, ...elementInfo, kind: z.literal('dice'), roll: lastRollSchema }),
  z.object({ ...common, ...elementInfo, kind: z.literal('wheel'), result: wheelResultSchema }),
  z.object({ ...common, kind: z.literal('rollAll'), items: z.array(rolledItemSchema).min(1).max(LIMITS.maxElementsPerTable) }),
])

export type HistoryEntry = z.infer<typeof historyEntrySchema>
export type RolledItem = z.infer<typeof rolledItemSchema>
