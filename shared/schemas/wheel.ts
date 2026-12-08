import { z } from 'zod'
import { LIMITS } from './limits'
import { colorSchema, emojiSchema, iconSchema, idSchema, isoDateSchema, labelSchema } from './common'

export const sectorSchema = z.object({
  id: idSchema,
  label: labelSchema,
  /** Peso relativo: un sector con peso 2 sale el doble de veces que uno con peso 1. */
  weight: z.number().positive().max(1000).default(1),
  icon: iconSchema.optional(),
  emoji: emojiSchema.optional(),
  color: colorSchema.optional(),
})

/** Resultado de un giro, guardado como texto para que editar la ruleta después no lo cambie. */
export const wheelResultSchema = z.object({ at: isoDateSchema, sectorId: idSchema, label: labelSchema })

/** Campos específicos del tipo ruleta (los comunes están en element.ts). */
export const wheelFields = {
  sectors: z.array(sectorSchema).min(1).max(LIMITS.maxSectorsPerWheel),
  /** Si es true, el sector que sale se elimina hasta que el usuario restablezca la ruleta. */
  noRepeat: z.boolean().default(false),
  usedSectorIds: z.array(idSchema).max(LIMITS.maxSectorsPerWheel).default([]),
  borderColor: colorSchema.optional(),
  /** Color del texto de los sectores (uno para toda la ruleta). Si no se indica, se usa negro o blanco según el contraste. */
  textColor: colorSchema.optional(),
  lastResult: wheelResultSchema.optional(),
}

export type Sector = z.infer<typeof sectorSchema>
