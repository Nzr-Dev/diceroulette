import type { TimerElement } from '../schemas'

/**
 * Lógica del temporizador sin reloj propio: quien llama proporciona la hora actual en
 * milisegundos (Date.now()). Así es fácil probarlo y el temporizador sigue siendo preciso
 * aunque el navegador ralentice una pestaña en segundo plano.
 */

/** Tiempo transcurrido hasta ahora, incluida la ejecución actual. */
export function timerElapsedMs(timer: TimerElement, nowMs: number): number {
  const currentRun =
    timer.status === 'running' && timer.startedAt !== null ? Math.max(0, nowMs - Date.parse(timer.startedAt)) : 0
  return timer.elapsedMs + currentRun
}

/** Lo que muestra la pantalla: tiempo restante en una cuenta atrás, tiempo transcurrido en un cronómetro. */
export function timerDisplayMs(timer: TimerElement, nowMs: number): number {
  const elapsed = timerElapsedMs(timer, nowMs)
  if (timer.mode === 'stopwatch') return elapsed
  return Math.max(0, (timer.durationSeconds ?? 0) * 1000 - elapsed)
}

export function startTimer(timer: TimerElement, nowMs: number): TimerElement {
  if (timer.status === 'running' || timer.status === 'finished') return timer
  return { ...timer, status: 'running', startedAt: new Date(nowMs).toISOString() }
}

export function pauseTimer(timer: TimerElement, nowMs: number): TimerElement {
  if (timer.status !== 'running') return timer
  return { ...timer, status: 'paused', elapsedMs: timerElapsedMs(timer, nowMs), startedAt: null }
}

export function resetTimer(timer: TimerElement): TimerElement {
  return { ...timer, status: 'idle', elapsedMs: 0, startedAt: null }
}

/** Se llama en cada pulso: marca la cuenta atrás como terminada cuando se agota el tiempo. */
export function tickTimer(timer: TimerElement, nowMs: number): TimerElement {
  if (timer.mode === 'countdown' && timer.status === 'running' && timerDisplayMs(timer, nowMs) <= 0) {
    return { ...timer, status: 'finished', elapsedMs: (timer.durationSeconds ?? 0) * 1000, startedAt: null }
  }
  return timer
}
