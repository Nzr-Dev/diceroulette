import type { Element } from '../schemas'
import type { Rng } from './random'
import { rollDice, type RollOutcome } from './rollDice'
import { spinWheel, type SpinOutcome } from './spinWheel'

type Success<T> = Extract<T, { ok: true }>

export type RollAllEntry =
  | { elementId: string; type: 'dice'; outcome: Success<RollOutcome> }
  | { elementId: string; type: 'wheel'; outcome: Success<SpinOutcome> }

export interface RollAllResult {
  /** Todos los elementos de la tabla, en el mismo orden, con los que se tiraron actualizados. */
  elements: Element[]
  /** Elementos en los que se tiró. */
  rolled: RollAllEntry[]
  /** Dados y ruletas que no se lanzaron: desactivados o sin opciones disponibles (exclusión). */
  skipped: { elementId: string; reason: 'disabled' | 'exhausted' }[]
}

/**
 * «Tirar todo»: lanza cada elemento de dados habilitado y hace girar cada ruleta habilitada.
 * Los contadores y temporizadores no se lanzan. Se omiten los elementos desactivados.
 */
export function rollAll(elements: readonly Element[], options: { rng?: Rng; now?: Date } = {}): RollAllResult {
  const next: Element[] = []
  const rolled: RollAllEntry[] = []
  const skipped: RollAllResult['skipped'] = []

  for (const element of elements) {
    if (element.type === 'dice') {
      const outcome = rollDice(element, options)
      if (outcome.ok) {
        next.push(outcome.element)
        rolled.push({ elementId: element.id, type: 'dice', outcome })
      } else {
        next.push(element)
        skipped.push({ elementId: element.id, reason: outcome.reason })
      }
    } else if (element.type === 'wheel') {
      const outcome = spinWheel(element, options)
      if (outcome.ok) {
        next.push(outcome.element)
        rolled.push({ elementId: element.id, type: 'wheel', outcome })
      } else {
        next.push(element)
        skipped.push({ elementId: element.id, reason: outcome.reason })
      }
    } else {
      next.push(element)
    }
  }

  return { elements: next, rolled, skipped }
}
