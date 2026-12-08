import { diceElementSchema, type DiceElement } from '../schemas'

export const STANDARD_SIDES = [4, 6, 8, 10, 12, 20, 100] as const

type NewId = () => string

const defaultNewId: NewId = () => globalThis.crypto.randomUUID()

function buildDie(name: string, faces: { label: string; value: number }[], newId: NewId, extra = {}): DiceElement {
  return diceElementSchema.parse({
    id: newId(),
    type: 'dice',
    name,
    // Los dados nuevos muestran cada dado por separado; el usuario activa la operación si quiere.
    useOperation: false,
    groups: [{ id: newId(), count: 1, faces: faces.map((face) => ({ id: newId(), ...face })) }],
    ...extra,
  })
}

/** Un dado estándar: d4, d6, d8, d10, d12, d20, d100… con caras numeradas desde 1. */
export function createStandardDie(sides: number, newId: NewId = defaultNewId): DiceElement {
  const faces = Array.from({ length: sides }, (_, i) => ({ label: String(i + 1), value: i + 1 }))
  // El d20 incluye crítico (20) y pifia (1) activados, como se usa en la mayoría de los juegos de rol.
  const highlights = sides === 20 ? { critical: { enabled: true }, fumble: { enabled: true } } : {}
  return buildDie(`d${sides}`, faces, newId, { highlights })
}

/** Dado Fate/Fudge: dos caras con menos, dos en blanco y dos con más. */
export function createFudgeDie(newId: NewId = defaultNewId): DiceElement {
  const faces = [
    { label: '-', value: -1 },
    { label: '-', value: -1 },
    { label: '0', value: 0 },
    { label: '0', value: 0 },
    { label: '+', value: 1 },
    { label: '+', value: 1 },
  ]
  return buildDie('dF', faces, newId)
}
