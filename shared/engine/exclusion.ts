import type { DiceElement } from '../schemas'

export interface ExclusionStatus {
  enabled: boolean
  /** Caras que aún pueden salir, sumadas entre todos los grupos. Null si la exclusión está desactivada. */
  remaining: number | null
  /** True cuando no es posible hacer la siguiente tirada hasta que el usuario restablezca el elemento. */
  exhausted: boolean
}

/**
 * Estado de la lista de exclusión. La lista se comparte entre todo el elemento, como al sacar
 * de una bolsa. No se puede tirar si a algún grupo le quedan menos caras que dados por lanzar.
 */
export function exclusionStatus(element: DiceElement): ExclusionStatus {
  if (!element.exclusion.enabled) return { enabled: false, remaining: null, exhausted: false }

  const used = new Set(element.exclusion.usedFaceIds)
  let remaining = 0
  let exhausted = false
  for (const group of element.groups) {
    const available = group.faces.reduce((count, face) => count + (used.has(face.id) ? 0 : 1), 0)
    remaining += available
    if (available < group.count) exhausted = true
  }
  return { enabled: true, remaining, exhausted }
}

/** Devuelve todas las caras a la bolsa. No modifica ningún otro elemento. */
export function resetExclusion(element: DiceElement): DiceElement {
  return { ...element, exclusion: { ...element.exclusion, usedFaceIds: [] } }
}
