import type { CounterElement } from '../schemas'
import { normalizeZero } from './rounding'

/** Elimina los errores de precisión de coma flotante: 0.1 + 0.2 pasa a ser 0.3. */
function cleanFloat(value: number): number {
  return Number(value.toFixed(10))
}

/** Valor del contador en `index` (0 es el primero). Los valores que faltan empiezan en el valor inicial. */
export function counterValueAt(counter: CounterElement, index = 0): number {
  if (index === 0) return counter.value
  return counter.extra?.[index - 1] ?? counter.initial
}

/** Establece el valor de un contador, respetando los mínimos, máximos y sus propias reglas. */
export function setCounterValue(counter: CounterElement, value: number, index = 0): CounterElement {
  let next = cleanFloat(value)
  if (!counter.allowDecimals) next = Math.round(next)

  const floor = Math.max(counter.min ?? -Infinity, counter.allowNegative ? -Infinity : 0)
  const ceiling = counter.max ?? Infinity
  next = normalizeZero(Math.min(Math.max(next, floor), ceiling))

  if (index === 0) return { ...counter, value: next }
  const extra = Array.from({ length: Math.max(counter.count - 1, index) }, (_, i) => counterValueAt(counter, i + 1))
  extra[index - 1] = next
  return { ...counter, extra }
}

/** Suma (dirección 1) o resta (dirección -1) un paso. El multiplicador se usa al mantener pulsado. */
export function stepCounter(counter: CounterElement, direction: 1 | -1, multiplier = 1, index = 0): CounterElement {
  return setCounterValue(counter, counterValueAt(counter, index) + direction * counter.step * multiplier, index)
}

/** Devuelve un contador a su valor inicial. */
export function resetCounterAt(counter: CounterElement, index: number): CounterElement {
  return setCounterValue(counter, counter.initial, index)
}

/** Devuelve cada contador del elemento a su valor inicial. */
export function resetCounter(counter: CounterElement): CounterElement {
  return { ...setCounterValue(counter, counter.initial), extra: Array.from({ length: Math.max(counter.count - 1, 0) }, () => setCounterValue(counter, counter.initial).value) }
}

/** Alertas cuyo valor coincide con el valor actual del contador en `index`, por ejemplo, la alerta para 0. */
export function reachedAlerts(counter: CounterElement, index = 0): CounterElement['alerts'] {
  const value = counterValueAt(counter, index)
  return counter.alerts.filter((alert) => alert.value === value)
}

/**
 * Color del número para el valor actual, o undefined para usar el predeterminado.
 * «Igual a» prevalece sobre los rangos. Si coinciden varios rangos, prevalece el cuyo valor esté más cerca
 * del contador (así que «como máximo 5» prevalece sobre «como máximo 10» si el contador está en 3).
 */
export function counterColor(counter: Pick<CounterElement, 'value' | 'color' | 'colorRules'>): string | undefined {
  const rules = counter.colorRules ?? []
  const equal = rules.find((rule) => rule.op === 'eq' && rule.value === counter.value)
  if (equal) return equal.color
  const ranges = rules
    .filter((rule) => (rule.op === 'gte' && counter.value >= rule.value) || (rule.op === 'lte' && counter.value <= rule.value))
    .sort((a, b) => Math.abs(counter.value - a.value) - Math.abs(counter.value - b.value))
  return ranges[0]?.color ?? counter.color
}
