import { z } from 'zod'
import { LIMITS, MAX_EXCLUDED_IDS } from './limits'
import {
  appearanceSchema,
  colorSchema,
  emojiSchema,
  iconSchema,
  idSchema,
  isoDateSchema,
  labelSchema,
  numberFormatSchema,
} from './common'

/** Una cara de un dado: una etiqueta que mostrar y un número opcional para operar. */
export const faceSchema = z.object({
  id: idSchema,
  label: labelSchema,
  /** Sin valor, la cara solo se muestra y no participa en las operaciones. */
  value: z.number().optional(),
  icon: iconSchema.optional(),
  emoji: emojiSchema.optional(),
  color: colorSchema.optional(),
})

/** Grupo de dados idénticos; por ejemplo, 2d6 = cantidad 2 con seis caras. */
export const diceGroupSchema = z.object({
  id: idSchema,
  count: z.int().min(1).max(LIMITS.maxDicePerGroup),
  faces: z.array(faceSchema).min(1).max(LIMITS.maxFacesPerDie),
})

/** Modificador fijo. El usuario lo activa y desactiva manualmente, incluso mientras juega. */
export const modifierSchema = z.object({
  id: idSchema,
  label: labelSchema.default(''),
  value: z.number(),
  /** Un modificador desactivado se muestra, pero no se suma en las siguientes tiradas. */
  enabled: z.boolean().default(true),
})

export const OPERATIONS = ['sum', 'subtract', 'multiply', 'divide', 'max', 'min', 'average'] as const

export const DIFFICULTY_MODES = ['atLeast', 'atMost'] as const

export const WINNER_MODES = ['highest', 'lowest', 'success'] as const

const toggleWithValueSchema = z.object({
  enabled: z.boolean().default(false),
  /** Si no se indica un valor, se usa la cara más alta (crítico) o la más baja (pifia). */
  value: z.number().optional(),
})

export const highlightsSchema = z.object({
  winner: z
    .object({
      enabled: z.boolean().default(false),
      mode: z.enum(WINNER_MODES).default('highest'),
    })
    .prefault({}),
  /** Número objetivo para el modo «éxito» y para compararlo con una dificultad. */
  difficulty: z.number().optional(),
  /** Hay éxito si el resultado es igual o superior (predeterminado) o igual o inferior a la dificultad. */
  difficultyMode: z.enum(DIFFICULTY_MODES).default('atLeast'),
  critical: toggleWithValueSchema.prefault({}),
  fumble: toggleWithValueSchema.prefault({}),
})

/** Exclusión: una opción que ya salió no puede volver a salir hasta que el usuario la restablezca. */
export const exclusionSchema = z.object({
  enabled: z.boolean().default(false),
  /** Caras ya extraídas, compartidas por todos los grupos del elemento (como al sacar de una bolsa). */
  usedFaceIds: z.array(idSchema).max(MAX_EXCLUDED_IDS).default([]),
})

/** Un dado de una tirada, guardado como texto para que editarlo después no lo cambie. */
export const rolledDieSchema = z.object({
  groupId: idSchema,
  faceId: idSchema,
  label: labelSchema,
  value: z.number().optional(),
  isCritical: z.boolean().default(false),
  isFumble: z.boolean().default(false),
  /** Varios dados pueden ser ganadores a la vez (empates). */
  isWinner: z.boolean().default(false),
  /** Valor de este dado con los modificadores aplicados. Solo cuando la operación está desactivada y hay un modificador activo. */
  modified: z.number().optional(),
})

/** Último resultado del elemento. */
export const lastRollSchema = z.object({
  at: isoDateSchema,
  results: z.array(rolledDieSchema).max(LIMITS.maxGroupsPerElement * LIMITS.maxDicePerGroup),
  /** Resultado de la operación antes de los modificadores. Null si no hay un valor numérico. */
  raw: z.number().nullable().default(null),
  /** Resultado final tras aplicar la operación, los modificadores y el redondeo. Null si no hay un valor numérico. */
  total: z.number().nullable(),
  /** Operación aplicada en esta tirada. Null si los dados se mostraron uno por uno. */
  operation: z.enum(OPERATIONS).nullable().default(null),
  /** True o false si hay una dificultad definida y un total; en caso contrario, null. */
  difficultyMet: z.boolean().nullable().default(null),
  error: z.enum(['divisionByZero']).optional(),
})

/** Campos específicos del tipo dados (los comunes están en element.ts). */
export const diceFields = {
  groups: z.array(diceGroupSchema).min(1).max(LIMITS.maxGroupsPerElement),
  modifiers: z.array(modifierSchema).max(LIMITS.maxModifiersPerElement).default([]),
  /**
   * Activada: los dados se combinan con `operation` y los modificadores se suman una vez al resultado.
   * Desactivada: cada dado se muestra por separado y los modificadores se suman a cada dado.
   * Está activada de forma predeterminada para que los elementos guardados antes de esta opción sigan funcionando igual; los dados nuevos empiezan desactivados.
   */
  useOperation: z.boolean().default(true),
  operation: z.enum(OPERATIONS).default('sum'),
  numberFormat: numberFormatSchema.prefault({}),
  highlights: highlightsSchema.prefault({}),
  exclusion: exclusionSchema.prefault({}),
  appearance: appearanceSchema.prefault({}),
  lastRoll: lastRollSchema.optional(),
}

export type Face = z.infer<typeof faceSchema>
export type DiceGroup = z.infer<typeof diceGroupSchema>
export type Modifier = z.infer<typeof modifierSchema>
export type Operation = (typeof OPERATIONS)[number]
export type LastRoll = z.infer<typeof lastRollSchema>
export type RolledDie = z.infer<typeof rolledDieSchema>
