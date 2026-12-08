import type { RolledDie } from '../schemas'

/** What to show for one die of a roll: its value with the modifiers when there are any, otherwise its label. */
export function dieText(die: Pick<RolledDie, 'label' | 'modified'>): string {
  return die.modified !== undefined ? String(die.modified) : die.label
}

/** All the dice of a roll as text, one after another: «5, 7, 3». */
export function resultsText(dice: readonly Pick<RolledDie, 'label' | 'modified'>[]): string {
  return dice.map(dieText).join(', ')
}
