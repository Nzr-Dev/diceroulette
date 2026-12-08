import type { Element, GameTable } from '../schemas'
import { LIMITS } from '../schemas'

type NewId = () => string

const defaultNewId: NewId = () => globalThis.crypto.randomUUID()

/** Asigna un identificador nuevo a cada `id` del valor, a cualquier profundidad. Los demás campos no se modifican. */
function withNewIds<T>(value: T, newId: NewId): T {
  if (Array.isArray(value)) return value.map((item) => withNewIds(item, newId)) as T
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(value)) {
      out[key] = key === 'id' && typeof inner === 'string' ? newId() : withNewIds(inner, newId)
    }
    return out as T
  }
  return value
}

/**
 * Elemento sin estado de juego: sin último resultado ni exclusiones, el contador en su
 * valor inicial y el temporizador detenido. Un elemento copiado siempre queda limpio.
 */
export function cleanElement(element: Element): Element {
  switch (element.type) {
    case 'dice': {
      const { lastRoll: _lastRoll, ...rest } = element
      return { ...rest, exclusion: { ...element.exclusion, usedFaceIds: [] } }
    }
    case 'wheel': {
      const { lastResult: _lastResult, ...rest } = element
      return { ...rest, usedSectorIds: [] }
    }
    case 'counter':
      return { ...element, value: element.initial, extra: element.extra?.map(() => element.initial) ?? [] }
    case 'timer':
      return { ...element, status: 'idle', elapsedMs: 0, startedAt: null }
  }
}

/** Copia de un elemento: limpia y con identificadores nuevos, para poder incluirla en cualquier tabla. */
export function copyElement(element: Element, newId: NewId = defaultNewId): Element {
  return withNewIds(cleanElement(element), newId)
}

/**
 * Copia de una tabla completa (duplicado o importación de una compartida): identificadores nuevos, elementos limpios,
 * no es la tabla rápida ni está eliminada. El nombre se pasa como argumento porque la etiqueta «copia» se traduce.
 */
export function copyTable(
  table: GameTable,
  options: { name?: string; newId?: NewId; now?: Date } = {},
): GameTable {
  const newId = options.newId ?? defaultNewId
  const now = (options.now ?? new Date()).toISOString()
  return {
    ...table,
    id: newId(),
    name: (options.name ?? table.name).slice(0, LIMITS.maxNameLength),
    isQuick: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    elements: table.elements.map((element) => copyElement(element, newId)),
  }
}
