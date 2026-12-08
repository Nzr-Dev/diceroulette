import { LIMITS, elementSchema, type DiceElement, type Element, type Face } from '../schemas'

type NewId = () => string
const defaultNewId: NewId = () => globalThis.crypto.randomUUID()

/** Caras numeradas del 1 a `sides`, cada una con etiqueta y valor. */
export function numberedFaces(sides: number, newId: NewId = defaultNewId): Face[] {
  const count = Math.min(Math.max(Math.floor(sides), 1), LIMITS.maxFacesPerDie)
  return Array.from({ length: count }, (_, i) => ({ id: newId(), label: String(i + 1), value: i + 1 }))
}

/** Añade un grupo de `count` dados con `sides` caras numeradas. No hace nada si se supera el límite de grupos. */
export function addGroup(element: DiceElement, sides = 6, count = 1, newId: NewId = defaultNewId): DiceElement {
  if (element.groups.length >= LIMITS.maxGroupsPerElement) return element
  return { ...element, groups: [...element.groups, { id: newId(), count, faces: numberedFaces(sides, newId) }] }
}

/** Elimina un grupo. Un elemento siempre conserva al menos uno. */
export function removeGroup(element: DiceElement, groupId: string): DiceElement {
  if (element.groups.length <= 1) return element
  return { ...element, groups: element.groups.filter((g) => g.id !== groupId) }
}

/**
 * Limpia un elemento editado: descarta las caras usadas que ya no existen (de lo contrario, la lista
 * de exclusión tendría valores fantasma) y elimina un valor de resaltado vacío.
 */
export function sanitizeDice(element: DiceElement): DiceElement {
  const existing = new Set(element.groups.flatMap((g) => g.faces.map((f) => f.id)))
  return {
    ...element,
    exclusion: { ...element.exclusion, usedFaceIds: element.exclusion.usedFaceIds.filter((id) => existing.has(id)) },
  }
}

const SYMBOLS = { sum: ' + ', subtract: ' − ', multiply: ' × ', divide: ' ÷ ' } as const

/** Texto breve para la fórmula de un elemento de dados, por ejemplo «1d20 + 2d6 +3» o «max(2d20)». */
export function formulaOf(element: DiceElement): string {
  const parts = element.groups.map((g) => `${g.count}d${g.faces.length}`)
  const op = element.operation
  const bonus = element.modifiers.reduce((sum, m) => sum + (m.enabled !== false ? m.value : 0), 0)
  const sign = `${bonus > 0 ? '+' : '−'}${Math.abs(bonus)}`
  // Sin operación, los dados se enumeran uno por uno y el modificador se aplica a cada uno («/d»).
  if (element.useOperation === false) return `${parts.join(', ')}${bonus !== 0 ? ` ${sign}/d` : ''}`
  let text: string
  if (op === 'max' || op === 'min') text = `${op}(${parts.join(', ')})`
  else if (op === 'average') text = `avg(${parts.join(', ')})`
  else text = parts.join(SYMBOLS[op])
  if (bonus !== 0) text += ` ${sign}`
  return text
}

export type ValidateResult = { ok: true; element: Element } | { ok: false; errors: string[] }

/** Valida un elemento editado con el mismo esquema que usan la base de datos y la importación. */
export function validateElement(input: unknown): ValidateResult {
  const parsed = elementSchema.safeParse(input)
  if (parsed.success) return { ok: true, element: parsed.data }
  const errors = parsed.error.issues.slice(0, 5).map((issue) => {
    const path = issue.path.filter((p) => typeof p === 'string').join(' › ')
    return path ? `${path}: ${issue.message}` : issue.message
  })
  return { ok: false, errors }
}

