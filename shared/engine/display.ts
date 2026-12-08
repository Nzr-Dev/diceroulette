import type { RolledDie } from '../schemas'

/** Qué mostrar para un dado de una tirada: su valor con modificadores, si los hay; de lo contrario, su etiqueta. */
export function dieText(die: Pick<RolledDie, 'label' | 'modified'>): string {
  return die.modified !== undefined ? String(die.modified) : die.label
}

/** Todos los dados de una tirada como texto, uno tras otro: «5, 7, 3». */
export function resultsText(dice: readonly Pick<RolledDie, 'label' | 'modified'>[]): string {
  return dice.map(dieText).join(', ')
}
