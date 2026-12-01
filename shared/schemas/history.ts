import { z } from 'zod'
import { LIMITS } from './limits'
import { idSchema, isoDateSchema, nameSchema } from './common'
import { lastRollSchema } from './dice'
import { wheelResultSchema } from './wheel'

const common = {
  tableId: idSchema,
  at: isoDateSchema,
  /** Free text, no player profiles: whoever the user typed. */
  player: nameSchema.optional(),
}

const elementInfo = {
  elementId: idSchema,
  /** Name of the element at the moment of the roll. */
  elementName: nameSchema,
}

/** One element inside a «roll all». */
export const rolledItemSchema = z.discriminatedUnion('kind', [
  z.object({ ...elementInfo, kind: z.literal('dice'), roll: lastRollSchema }),
  z.object({ ...elementInfo, kind: z.literal('wheel'), result: wheelResultSchema }),
])

/**
 * One line of the history. The history lives only on the device, in its own
 * local store, outside the table JSON (so it is never exported or synced).
 * «Roll all» is ONE line with every result inside, so it counts once against the limit.
 */
export const historyEntrySchema = z.discriminatedUnion('kind', [
  z.object({ ...common, ...elementInfo, kind: z.literal('dice'), roll: lastRollSchema }),
  z.object({ ...common, ...elementInfo, kind: z.literal('wheel'), result: wheelResultSchema }),
  z.object({ ...common, kind: z.literal('rollAll'), items: z.array(rolledItemSchema).min(1).max(LIMITS.maxElementsPerTable) }),
])

export type HistoryEntry = z.infer<typeof historyEntrySchema>
export type RolledItem = z.infer<typeof rolledItemSchema>
