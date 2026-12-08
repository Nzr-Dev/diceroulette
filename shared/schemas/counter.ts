import { z } from 'zod'
import { LIMITS } from './limits'
import { colorSchema, idSchema, labelSchema } from './common'

/** Alerta que se muestra cuando el contador llega a un valor, por ejemplo, 0. */
export const counterAlertSchema = z.object({
  id: idSchema,
  value: z.number(),
  message: labelSchema.default(''),
  color: colorSchema.optional(),
})

export const COLOR_RULE_OPERATORS = ['eq', 'gte', 'lte'] as const

/** Cambia el color del número cuando el valor coincide: igual a, como mínimo o como máximo un valor. Solo es visual. */
export const counterColorRuleSchema = z.object({
  id: idSchema,
  op: z.enum(COLOR_RULE_OPERATORS).default('eq'),
  value: z.number(),
  color: colorSchema,
})

/** Campos específicos del tipo contador (los comunes están en element.ts). */
export const counterFields = {
  value: z.number().default(0),
  /** Número de contadores del elemento. Todos comparten las mismas reglas, colores y límites. */
  count: z.number().int().min(1).max(LIMITS.maxCountersPerElement).default(1),
  /** Valores de los contadores 2.º, 3.º… El primero es `value`. Los que falten empiezan en `initial`. */
  extra: z.array(z.number()).max(LIMITS.maxCountersPerElement).default([]),
  initial: z.number().default(0),
  /** Null significa que no hay límite. */
  min: z.number().nullable().default(null),
  max: z.number().nullable().default(null),
  step: z.number().positive().default(1),
  allowNegative: z.boolean().default(true),
  allowDecimals: z.boolean().default(false),
  /** Color del número. Si no se indica, se usa el color de texto del tema. */
  color: colorSchema.optional(),
  colorRules: z.array(counterColorRuleSchema).max(LIMITS.maxAlertsPerCounter).default([]),
  alerts: z.array(counterAlertSchema).max(LIMITS.maxAlertsPerCounter).default([]),
  /** Gira el contador en incrementos de 90º para quienes juegan sentados a los lados o enfrente. */
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
}

/** Reglas entre campos que se aplican al contador completo. */
export function checkCounter(
  counter: {
    value: number
    min: number | null
    max: number | null
    allowNegative: boolean
    allowDecimals: boolean
    colorRules?: { op: string; value: number }[]
  },
  ctx: z.RefinementCtx,
): void {
  const { value, min, max, allowNegative, allowDecimals } = counter
  // Dos reglas del mismo tipo para el mismo valor entrarían en conflicto.
  const seen = new Set<string>()
  for (const [i, rule] of (counter.colorRules ?? []).entries()) {
    const key = `${rule.op}:${rule.value}`
    if (seen.has(key)) ctx.addIssue({ code: 'custom', path: ['colorRules', i, 'value'], message: 'two color rules of the same kind for the same value' })
    seen.add(key)
  }
  if (min !== null && max !== null && min > max) {
    ctx.addIssue({ code: 'custom', path: ['min'], message: 'min cannot be greater than max' })
  }
  if (min !== null && value < min) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: 'value is below min' })
  }
  if (max !== null && value > max) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: 'value is above max' })
  }
  if (!allowNegative && value < 0) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: 'negative values are not allowed' })
  }
  if (!allowDecimals && !Number.isInteger(value)) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: 'decimal values are not allowed' })
  }
}
