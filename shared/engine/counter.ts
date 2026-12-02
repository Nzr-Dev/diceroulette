import type { CounterElement } from '../schemas'
import { normalizeZero } from './rounding'

/** Removes floating point noise: 0.1 + 0.2 becomes 0.3. */
function cleanFloat(value: number): number {
  return Number(value.toFixed(10))
}

/** Value of the counter at `index` (0 is the first one). Missing values start at the initial value. */
export function counterValueAt(counter: CounterElement, index = 0): number {
  if (index === 0) return counter.value
  return counter.extra?.[index - 1] ?? counter.initial
}

/** Sets the value of one counter, keeping it inside the minimum, the maximum and the counter's own rules. */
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

/** Adds (direction 1) or subtracts (direction -1) one step. The multiplier is for long presses. */
export function stepCounter(counter: CounterElement, direction: 1 | -1, multiplier = 1, index = 0): CounterElement {
  return setCounterValue(counter, counterValueAt(counter, index) + direction * counter.step * multiplier, index)
}

/** One counter goes back to the initial value. */
export function resetCounterAt(counter: CounterElement, index: number): CounterElement {
  return setCounterValue(counter, counter.initial, index)
}

/** Every counter of the element goes back to the initial value. */
export function resetCounter(counter: CounterElement): CounterElement {
  return { ...setCounterValue(counter, counter.initial), extra: Array.from({ length: Math.max(counter.count - 1, 0) }, () => setCounterValue(counter, counter.initial).value) }
}

/** Alerts whose value is the current value of the counter at `index`, for example the alert for 0. */
export function reachedAlerts(counter: CounterElement, index = 0): CounterElement['alerts'] {
  const value = counterValueAt(counter, index)
  return counter.alerts.filter((alert) => alert.value === value)
}

/**
 * Color of the number for the current value, or undefined for the default.
 * «Equal to» wins over ranges. Between several ranges that match, the one whose value is closest to
 * the counter's value wins (so «at most 5» beats «at most 10» when the counter is at 3).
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
