import { z } from 'zod'
import { LIMITS } from './limits'
import { colorSchema, idSchema, labelSchema } from './common'

/** Alert shown when the counter reaches a value, for example 0. */
export const counterAlertSchema = z.object({
  id: idSchema,
  value: z.number(),
  message: labelSchema.default(''),
  color: colorSchema.optional(),
})

export const COLOR_RULE_OPERATORS = ['eq', 'gte', 'lte'] as const

/** Changes the color of the number when the value matches: equal to, at least or at most a value. Only looks. */
export const counterColorRuleSchema = z.object({
  id: idSchema,
  op: z.enum(COLOR_RULE_OPERATORS).default('eq'),
  value: z.number(),
  color: colorSchema,
})

/** Fields specific to the counter type (the common ones are in element.ts). */
export const counterFields = {
  value: z.number().default(0),
  /** How many counters the element holds. All of them share the same rules, colors and limits. */
  count: z.number().int().min(1).max(LIMITS.maxCountersPerElement).default(1),
  /** Values of the 2nd, 3rd… counters. The first one is `value`. Missing ones start at `initial`. */
  extra: z.array(z.number()).max(LIMITS.maxCountersPerElement).default([]),
  initial: z.number().default(0),
  /** Null means no limit. */
  min: z.number().nullable().default(null),
  max: z.number().nullable().default(null),
  step: z.number().positive().default(1),
  allowNegative: z.boolean().default(true),
  allowDecimals: z.boolean().default(false),
  /** Color of the number. Without it, the text color of the theme. */
  color: colorSchema.optional(),
  colorRules: z.array(counterColorRuleSchema).max(LIMITS.maxAlertsPerCounter).default([]),
  alerts: z.array(counterAlertSchema).max(LIMITS.maxAlertsPerCounter).default([]),
  /** Turns the counter 90º at a time, for players sitting at the sides or opposite each other. */
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
}

/** Cross-field rules that apply to the whole counter. */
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
  // Two rules of the same kind for the same value would collide.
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
