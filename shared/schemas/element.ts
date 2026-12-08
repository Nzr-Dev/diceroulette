import { z } from 'zod'
import { colorSchema, emojiSchema, iconSchema, idSchema, nameSchema } from './common'
import { diceFields } from './dice'
import { wheelFields } from './wheel'
import { counterFields, checkCounter } from './counter'
import { timerFields, checkTimer } from './timer'

export const ELEMENT_TYPES = ['dice', 'wheel', 'counter', 'timer'] as const

/** Campos comunes a todos los elementos, sea cual sea su tipo. */
const baseFields = {
  id: idSchema,
  name: nameSchema,
  /** «Tirar todo» omite un elemento desactivado; no funciona hasta que se vuelve a activar. */
  enabled: z.boolean().default(true),
  color: colorSchema.optional(),
  icon: iconSchema.optional(),
  emoji: emojiSchema.optional(),
}

export const diceElementSchema = z.object({ ...baseFields, type: z.literal('dice'), ...diceFields })
export const wheelElementSchema = z.object({ ...baseFields, type: z.literal('wheel'), ...wheelFields })
export const counterElementSchema = z
  .object({ ...baseFields, type: z.literal('counter'), ...counterFields })
  .superRefine(checkCounter)
export const timerElementSchema = z
  .object({ ...baseFields, type: z.literal('timer'), ...timerFields })
  .superRefine(checkTimer)

/** Cualquier elemento de una tabla. El campo `type` determina qué esquema se aplica. */
export const elementSchema = z.discriminatedUnion('type', [
  diceElementSchema,
  wheelElementSchema,
  counterElementSchema,
  timerElementSchema,
])

export type DiceElement = z.infer<typeof diceElementSchema>
export type WheelElement = z.infer<typeof wheelElementSchema>
export type CounterElement = z.infer<typeof counterElementSchema>
export type TimerElement = z.infer<typeof timerElementSchema>
export type Element = z.infer<typeof elementSchema>
export type ElementType = (typeof ELEMENT_TYPES)[number]
