import type { DiceElement } from '../schemas'

type Highlights = DiceElement['highlights']

/** Datos que necesitan los resaltados sobre un dado de la tirada. */
export interface DieInfo {
  /** Valor numérico de la cara obtenida. Undefined para caras que solo contienen texto. */
  value: number | undefined
  /** Valores numéricos mínimo y máximo entre las caras de su grupo (null si no hay ninguno). */
  groupMin: number | null
  groupMax: number | null
  /** Valor de ese dado con los modificadores aplicados; se usa para alcanzar la dificultad. De forma predeterminada, es `value`. */
  compare?: number
}

export interface DieFlags {
  isCritical: boolean
  isFumble: boolean
  isWinner: boolean
}

/**
 * Determina qué dados son críticos, pifias o ganadores.
 * - Crítico: value >= el valor configurado (de forma predeterminada, la cara más alta de su grupo).
 * - Pifia: value <= el valor configurado (de forma predeterminada, la cara más baja de su grupo).
 * - Ganador: el dado más alto, el más bajo o todos los dados que alcanzan la dificultad.
 *   Empates: todos los dados empatados son ganadores y el usuario decide qué hacer.
 * Los dados sin valor numérico nunca se resaltan.
 */
export function computeHighlights(dice: readonly DieInfo[], highlights: Highlights): DieFlags[] {
  const numeric = dice.flatMap((die) => (die.value === undefined ? [] : [die.value]))

  let winnerTest: (value: number) => boolean = () => false
  if (highlights.winner.enabled && numeric.length > 0) {
    if (highlights.winner.mode === 'highest') {
      const best = Math.max(...numeric)
      winnerTest = (value) => value === best
    } else if (highlights.winner.mode === 'lowest') {
      const best = Math.min(...numeric)
      winnerTest = (value) => value === best
    } else if (highlights.difficulty !== undefined) {
      const target = highlights.difficulty
      winnerTest = highlights.difficultyMode === 'atMost' ? (value) => value <= target : (value) => value >= target
    }
  }

  return dice.map((die) => {
    if (die.value === undefined) return { isCritical: false, isFumble: false, isWinner: false }

    const criticalAt = highlights.critical.value ?? die.groupMax
    const fumbleAt = highlights.fumble.value ?? die.groupMin
    return {
      isCritical: highlights.critical.enabled && criticalAt !== null && die.value >= criticalAt,
      isFumble: highlights.fumble.enabled && fumbleAt !== null && die.value <= fumbleAt,
      isWinner: winnerTest(highlights.winner.mode === 'success' ? (die.compare ?? die.value) : die.value),
    }
  })
}
