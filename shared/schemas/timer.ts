import { z } from 'zod'
import { LIMITS } from './limits'
import { isoDateSchema } from './common'

export const TIMER_MODES = ['countdown', 'stopwatch'] as const
export const TIMER_STATUSES = ['idle', 'running', 'paused', 'finished'] as const

/** Campos específicos del tipo temporizador (los comunes están en element.ts). */
export const timerFields = {
  /** countdown = cuenta atrás; stopwatch = cuenta hacia delante. */
  mode: z.enum(TIMER_MODES).default('countdown'),
  /** Solo para la cuenta atrás. */
  durationSeconds: z.int().min(1).max(LIMITS.maxTimerSeconds).optional(),
  status: z.enum(TIMER_STATUSES).default('idle'),
  /** Tiempo acumulado antes de la ejecución actual, en milisegundos. */
  elapsedMs: z.number().min(0).default(0),
  /** Momento en que comenzó la ejecución actual. Null si no está en marcha. */
  startedAt: isoDateSchema.nullable().default(null),
}

/** Reglas entre campos que se aplican al temporizador completo. */
export function checkTimer(
  timer: { mode: string; durationSeconds?: number; status: string; startedAt: string | null },
  ctx: z.RefinementCtx,
): void {
  if (timer.mode === 'countdown' && timer.durationSeconds === undefined) {
    ctx.addIssue({ code: 'custom', path: ['durationSeconds'], message: 'a countdown needs a duration' })
  }
  if (timer.status === 'running' && timer.startedAt === null) {
    ctx.addIssue({ code: 'custom', path: ['startedAt'], message: 'a running timer needs startedAt' })
  }
}
