import {
  LIMITS,
  type CounterElement, type Element, type Sector, type TimerElement, type WheelElement,
} from '../schemas'
import { counterValueAt, resetTimer, setCounterValue } from '../engine'
import { sanitizeDice } from './dice'

type NewId = () => string
const defaultNewId: NewId = () => globalThis.crypto.randomUUID()

/** Un sector por línea no vacía. Se ignoran las líneas que superan el límite. */
export function sectorsFromLines(text: string, max: number = LIMITS.maxSectorsPerWheel, newId: NewId = defaultNewId): Sector[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().slice(0, LIMITS.maxNameLength))
    .filter((line) => line.length > 0)
    .slice(0, Math.max(max, 0))
    .map((label) => ({ id: newId(), label, weight: 1 }))
}

/** Añade sectores sin superar el límite de la ruleta. */
export function addSectors(wheel: WheelElement, sectors: Sector[]): WheelElement {
  const room = LIMITS.maxSectorsPerWheel - wheel.sectors.length
  return { ...wheel, sectors: [...wheel.sectors, ...sectors.slice(0, Math.max(room, 0))] }
}

/** Convierte los segundos en minutos y segundos para los dos campos de entrada, y viceversa. */
export function splitDuration(totalSeconds: number): { minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor(totalSeconds))
  return { minutes: Math.floor(total / 60), seconds: total % 60 }
}

export function joinDuration(minutes: number, seconds: number): number {
  const total = Math.floor(Math.max(minutes, 0)) * 60 + Math.floor(Math.max(seconds, 0))
  return Math.min(total, LIMITS.maxTimerSeconds)
}

function sanitizeWheel(wheel: WheelElement): WheelElement {
  const existing = new Set(wheel.sectors.map((s) => s.id))
  return { ...wheel, usedSectorIds: wheel.usedSectorIds.filter((id) => existing.has(id)) }
}

/** Tras cambiar los límites, los valores actual e inicial se ajustan para respetarlos. */
function sanitizeCounter(counter: CounterElement): CounterElement {
  const initial = setCounterValue({ ...counter, value: counter.initial }, counter.initial).value
  let next = setCounterValue({ ...counter, initial }, counter.value)
  // Los demás contadores siguen los mismos límites; la lista se recorta o completa para coincidir con `count`.
  const extra = Array.from({ length: Math.max(counter.count - 1, 0) }, (_, i) => counterValueAt(next, i + 1))
  next = { ...next, extra }
  for (let i = 1; i < counter.count; i++) next = setCounterValue(next, counterValueAt(next, i), i)
  return { ...next, extra: next.extra.slice(0, Math.max(counter.count - 1, 0)) }
}

/** Cambiar el modo o el tiempo reinicia el temporizador: una ejecución anterior no tiene sentido con una duración nueva. */
function sanitizeTimer(timer: TimerElement, original?: Element): TimerElement {
  if (original?.type === 'timer' && (original.mode !== timer.mode || original.durationSeconds !== timer.durationSeconds)) {
    return resetTimer(timer)
  }
  return timer
}

/** Limpia un elemento editado, sea del tipo que sea, antes de validarlo y guardarlo. */
export function sanitizeElement(draft: Element, original?: Element): Element {
  switch (draft.type) {
    case 'dice': return sanitizeDice(draft)
    case 'wheel': return sanitizeWheel(draft)
    case 'counter': return sanitizeCounter(draft)
    case 'timer': return sanitizeTimer(draft, original)
  }
}
