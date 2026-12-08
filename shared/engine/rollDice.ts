import type { DiceElement, LastRoll, RolledDie } from '../schemas'
import { cryptoRng, type Rng } from './random'
import { applyOperation } from './operations'
import { roundResult } from './rounding'
import { computeHighlights, type DieInfo } from './highlights'
import { exclusionStatus } from './exclusion'

export type RollFailure = 'disabled' | 'exhausted'

export type RollOutcome =
  | {
      ok: true
      /** La tirada, lista para mostrarse y añadirse al historial. */
      roll: LastRoll
      /** El elemento con la tirada guardada en `lastRoll` y la lista de exclusión actualizada. */
      element: DiceElement
      /** True si la exclusión está activada y no se podrá volver a tirar hasta restablecer el elemento. */
      exhaustedAfter: boolean
    }
  | { ok: false; reason: RollFailure }

export interface RollOptions {
  rng?: Rng
  now?: Date
}

/**
 * Lanza un elemento de dados. No modifica el elemento recibido: devuelve uno nuevo.
 * El resultado se decide aquí, en el momento de la tirada. La animación solo lo muestra.
 */
export function rollDice(element: DiceElement, options: RollOptions = {}): RollOutcome {
  const rng = options.rng ?? cryptoRng
  const now = options.now ?? new Date()

  if (!element.enabled) return { ok: false, reason: 'disabled' }
  const useExclusion = element.exclusion.enabled
  if (useExclusion && exclusionStatus(element).exhausted) return { ok: false, reason: 'exhausted' }

  const modifiersTotal = element.modifiers.reduce((sum, modifier) => sum + (modifier.enabled !== false ? modifier.value : 0), 0)
  const combine = element.useOperation !== false
  const used = new Set(element.exclusion.usedFaceIds)
  const results: RolledDie[] = []
  const infos: DieInfo[] = []

  for (const group of element.groups) {
    const numeric = group.faces.flatMap((face) => (face.value === undefined ? [] : [face.value]))
    const groupMin = numeric.length > 0 ? Math.min(...numeric) : null
    const groupMax = numeric.length > 0 ? Math.max(...numeric) : null

    // Con la exclusión activada, los dados del grupo se extraen de las caras que quedan en la bolsa.
    const pool = useExclusion ? group.faces.filter((face) => !used.has(face.id)) : group.faces

    for (let i = 0; i < group.count; i++) {
      const index = rng.int(pool.length)
      const face = pool[index]
      if (!face) throw new Error('No faces left to roll')
      if (useExclusion) {
        used.add(face.id)
        pool.splice(index, 1)
      }
      // Sin una operación, los modificadores se aplican por separado a cada dado.
      const modified = !combine && face.value !== undefined && modifiersTotal !== 0 ? roundResult(face.value + modifiersTotal, element.numberFormat) : undefined
      results.push({
        groupId: group.id,
        faceId: face.id,
        label: face.label,
        ...(face.value !== undefined && { value: face.value }),
        ...(modified !== undefined && { modified }),
        isCritical: false,
        isFumble: false,
        isWinner: false,
      })
      infos.push({ value: face.value, groupMin, groupMax, ...(modified !== undefined && { compare: modified }) })
    }
  }

  const flags = computeHighlights(infos, element.highlights)
  const flagged = results.map((die, i) => ({ ...die, ...flags[i] }))

  const values = flagged.flatMap((die) => (die.value === undefined ? [] : [die.value]))
  const operated = combine ? applyOperation(element.operation, values) : null

  let raw: number | null = null
  let total: number | null = null
  let error: LastRoll['error']
  if (operated?.ok) {
    raw = roundResult(operated.value, element.numberFormat)
    total = roundResult(operated.value + modifiersTotal, element.numberFormat)
  } else if (operated && !operated.ok && operated.error === 'divisionByZero') {
    error = 'divisionByZero'
  }

  const difficulty = element.highlights.difficulty
  const roll: LastRoll = {
    at: now.toISOString(),
    results: flagged,
    raw,
    total,
    operation: combine ? element.operation : null,
    difficultyMet:
      difficulty !== undefined && total !== null ? (element.highlights.difficultyMode === 'atMost' ? total <= difficulty : total >= difficulty) : null,
    ...(error && { error }),
  }

  const updated: DiceElement = {
    ...element,
    lastRoll: roll,
    exclusion: useExclusion ? { ...element.exclusion, usedFaceIds: [...used] } : element.exclusion,
  }

  return { ok: true, roll, element: updated, exhaustedAfter: exclusionStatus(updated).exhausted }
}
