import { defineStore } from 'pinia'
import { ref } from 'vue'
import { cleanElement, copyElement } from '#shared/tables'
import {
  pauseTimer, resetCounter, resetCounterAt, resetExclusion, resetTimer, resetWheel, rollAll, rollDice, setCounterValue,
  spinWheel, startTimer, stepCounter, tickTimer,
} from '#shared/engine'
import {
  elementSchema, LIMITS, type Element, type GameTable, type HistoryEntry, type RolledItem,
} from '#shared/schemas'
import { addHistory, clearHistory, getQuickTable, getTable, listHistory, saveTable, type HistoryRow } from '../db'
import { getDb, plain } from './context'
import { useSettingsStore } from './settings'

/** Milisegundos que se esperan tras el último cambio antes de guardar. */
export const AUTOSAVE_MS = 300
const MAX_UNDO = 20

export type Mode = 'play' | 'edit'
export type Result = { ok: true } | { ok: false; error: string }
export type PlayFailure = 'notFound' | 'disabled' | 'exhausted' | 'notRollable'

/** Tabla abierta: se puede usar, editar y guardar automáticamente. */
export const useTableStore = defineStore('table', () => {
  const table = ref<GameTable | null>(null)
  const mode = ref<Mode>('play')
  const history = ref<HistoryRow[]>([])
  const saveError = ref<string | null>(null)
  const dirty = ref(false)
  /** Elementos eliminados durante esta sesión, con el más reciente al final, para «Deshacer». */
  const removed = ref<{ element: Element; index: number }[]>([])
  /** Se activa con «tirar todo»: cada elemento de `ids` ejecuta su animación de tirada al mismo tiempo. */
  const rollAllAnimation = ref<{ n: number; ids: string[] }>({ n: 0, ids: [] })

  let timeout: ReturnType<typeof setTimeout> | undefined
  let queue: Promise<void> = Promise.resolve()

  // ---------- guardado ----------

  function scheduleSave(): void {
    dirty.value = true
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => void flush(), AUTOSAVE_MS)
  }

  /** Guarda ahora si hay algo que guardar. Espera a que terminen los guardados en curso. */
  function flush(): Promise<void> {
    if (timeout) clearTimeout(timeout)
    timeout = undefined
    queue = queue.then(async () => {
      if (!dirty.value || !table.value) return
      dirty.value = false
      const result = await saveTable(getDb(), plain(table.value))
      if (result.ok) {
        saveError.value = null
        if (table.value?.id === result.table.id) table.value.updatedAt = result.table.updatedAt
      } else {
        saveError.value = result.error
        dirty.value = true
      }
    })
    return queue
  }

  // ---------- apertura y cierre ----------

  async function load(id: string): Promise<boolean> {
    await close()
    const found = await getTable(getDb(), id)
    if (!found) return false
    table.value = found
    history.value = await listHistory(getDb(), found.id, useSettingsStore().settings.historyLimit)
    return true
  }

  /** Abre la tabla rápida de la página de inicio (se crea la primera vez). */
  async function loadQuick(name: string): Promise<void> {
    await close()
    const quick = await getQuickTable(getDb(), name)
    table.value = quick
    history.value = await listHistory(getDb(), quick.id, useSettingsStore().settings.historyLimit)
  }

  async function close(): Promise<void> {
    await flush()
    table.value = null
    history.value = []
    removed.value = []
    mode.value = 'play'
    saveError.value = null
  }

  // ---------- utilidades ----------

  function indexOf(id: string): number {
    return table.value?.elements.findIndex((e) => e.id === id) ?? -1
  }

  function find(id: string): Element | undefined {
    return table.value?.elements.find((e) => e.id === id)
  }

  function replace(element: Element): void {
    const index = indexOf(element.id)
    if (!table.value || index < 0) return
    table.value.elements[index] = element
    scheduleSave()
  }

  /** Aplica una función a un elemento y guarda el resultado. El motor solo recibe datos simples. */
  function change(id: string, fn: (element: Element) => Element): boolean {
    const current = find(id)
    if (!current) return false
    replace(fn(plain(current)))
    return true
  }

  async function record(entry: HistoryEntry): Promise<void> {
    const limit = useSettingsStore().settings.historyLimit
    await addHistory(getDb(), entry, limit)
    if (table.value) history.value = await listHistory(getDb(), table.value.id, limit)
  }

  // ---------- tabla ----------

  function rename(name: string): void {
    if (!table.value) return
    table.value.name = name
    scheduleSave()
  }

  function setMode(next: Mode): void {
    mode.value = next
  }

  // ---------- elementos (modo de edición) ----------

  function addElement(element: unknown): Result {
    if (!table.value) return { ok: false, error: 'No table is open' }
    if (table.value.elements.length >= LIMITS.maxElementsPerTable) return { ok: false, error: 'Too many elements' }
    const parsed = elementSchema.safeParse(element)
    if (!parsed.success) return { ok: false, error: 'Invalid element' }
    if (indexOf(parsed.data.id) >= 0) return { ok: false, error: 'Duplicated element id' }
    table.value.elements.push(parsed.data)
    scheduleSave()
    return { ok: true }
  }

  /** Sustituye un elemento por su versión editada (el editor envía el elemento completo). */
  function updateElement(element: unknown): Result {
    const parsed = elementSchema.safeParse(element)
    if (!parsed.success) return { ok: false, error: 'Invalid element' }
    if (indexOf(parsed.data.id) < 0) return { ok: false, error: 'Element not found' }
    replace(parsed.data)
    return { ok: true }
  }

  function removeElement(id: string): boolean {
    const index = indexOf(id)
    const element = find(id)
    if (!table.value || !element) return false
    removed.value.push({ element: plain(element), index })
    if (removed.value.length > MAX_UNDO) removed.value.shift()
    table.value.elements.splice(index, 1)
    scheduleSave()
    return true
  }

  /** «Deshacer» la última eliminación: el elemento vuelve a su sitio. */
  function undoRemoveElement(): boolean {
    const last = removed.value.pop()
    if (!last || !table.value) return false
    table.value.elements.splice(Math.min(last.index, table.value.elements.length), 0, last.element)
    scheduleSave()
    return true
  }

  function moveElement(from: number, to: number): boolean {
    const list = table.value?.elements
    if (!list || from < 0 || from >= list.length || to < 0 || to >= list.length) return false
    const [item] = list.splice(from, 1)
    if (!item) return false
    list.splice(to, 0, item)
    scheduleSave()
    return true
  }

  function toggleEnabled(id: string): boolean {
    return change(id, (e) => ({ ...e, enabled: !e.enabled }))
  }

  /** Activa o desactiva un modificador de un elemento de dados (se aplica a partir de la próxima tirada). */
  function toggleModifier(elementId: string, modifierId: string): boolean {
    return change(elementId, (e) => {
      if (e.type !== 'dice') return e
      return { ...e, modifiers: e.modifiers.map((m) => (m.id === modifierId ? { ...m, enabled: !m.enabled } : m)) }
    })
  }

  /** Copia uno o varios elementos, limpios, a otra tabla de la biblioteca. */
  async function copyElementsTo(ids: string[], targetTableId: string): Promise<Result> {
    const sources = ids.flatMap((id) => {
      const element = find(id)
      return element ? [plain(element)] : []
    })
    if (sources.length === 0) return { ok: false, error: 'Nothing to copy' }
    await flush()
    const target = targetTableId === table.value?.id ? table.value : await getTable(getDb(), targetTableId)
    if (!target) return { ok: false, error: 'Table not found' }
    if (target.elements.length + sources.length > LIMITS.maxElementsPerTable) return { ok: false, error: 'Too many elements' }
    const copies = sources.map((e) => copyElement(e))
    if (target === table.value) {
      table.value.elements.push(...copies)
      scheduleSave()
      return { ok: true }
    }
    const saved = await saveTable(getDb(), { ...plain(target), elements: [...plain(target).elements, ...copies] })
    return saved.ok ? { ok: true } : { ok: false, error: saved.error }
  }

  // ---------- juego ----------

  /** Lanza un elemento de dados o hace girar una ruleta. Añade una línea al historial. */
  async function roll(id: string, options: { player?: string } = {}): Promise<{ ok: true } | { ok: false; reason: PlayFailure }> {
    const element = find(id)
    if (!table.value || !element) return { ok: false, reason: 'notFound' }
    const tableId = table.value.id
    const player = options.player?.trim() || undefined
    const base = { tableId, elementId: element.id, elementName: element.name, ...(player && { player }) }

    if (element.type === 'dice') {
      const outcome = rollDice(plain(element))
      if (!outcome.ok) return { ok: false, reason: outcome.reason }
      replace(outcome.element)
      await record({ ...base, kind: 'dice', at: outcome.roll.at, roll: outcome.roll })
      return { ok: true }
    }
    if (element.type === 'wheel') {
      const outcome = spinWheel(plain(element))
      if (!outcome.ok) return { ok: false, reason: outcome.reason }
      replace(outcome.element)
      await record({ ...base, kind: 'wheel', at: outcome.result.at, result: outcome.result })
      return { ok: true }
    }
    return { ok: false, reason: 'notRollable' }
  }

  /** «Tirar todo»: cada dado y ruleta habilitados. */
  async function rollEverything(options: { player?: string } = {}) {
    if (!table.value) return { rolled: 0, skipped: [] as { elementId: string; reason: 'disabled' | 'exhausted' }[] }
    const result = rollAll(plain(table.value.elements))
    table.value.elements = result.elements
    scheduleSave()
    rollAllAnimation.value = { n: rollAllAnimation.value.n + 1, ids: result.rolled.map((r) => r.elementId) }
    const player = options.player?.trim() || undefined
    // UNA línea de historial para todo «tirar todo», con el nombre de quien juega y todos los resultados.
    const items: RolledItem[] = []
    for (const entry of result.rolled) {
      const element = find(entry.elementId)
      if (!element) continue
      const info = { elementId: element.id, elementName: element.name }
      if (entry.type === 'dice') items.push({ ...info, kind: 'dice', roll: entry.outcome.roll })
      else items.push({ ...info, kind: 'wheel', result: entry.outcome.result })
    }
    if (items.length > 0 && table.value) {
      await record({ tableId: table.value.id, kind: 'rollAll', at: new Date().toISOString(), ...(player && { player }), items })
    }
    return { rolled: result.rolled.length, skipped: result.skipped }
  }

  /** Restablece un elemento: lista de exclusión, sectores de la ruleta, valor del contador o temporizador. */
  function resetElement(id: string): boolean {
    return change(id, (e) => {
      switch (e.type) {
        case 'dice': return resetExclusion(e)
        case 'wheel': return resetWheel(e)
        case 'counter': return resetCounter(e)
        case 'timer': return resetTimer(e)
      }
    })
  }

  /** Reinicia toda la tabla: limpia cada elemento, como en una partida nueva. Conserva el historial. */
  function resetAll(): void {
    if (!table.value) return
    table.value.elements = plain(table.value.elements).map(cleanElement)
    scheduleSave()
  }

  // ---------- contadores ----------

  function step(id: string, direction: 1 | -1, multiplier = 1, index = 0): boolean {
    return change(id, (e) => (e.type === 'counter' ? stepCounter(e, direction, multiplier, index) : e))
  }

  function setCounter(id: string, value: number, index = 0): boolean {
    return change(id, (e) => (e.type === 'counter' ? setCounterValue(e, value, index) : e))
  }

  /** Restablece UN contador de un elemento con varios contadores a su valor inicial. */
  function resetCounterAtIndex(id: string, index: number): boolean {
    return change(id, (e) => (e.type === 'counter' ? resetCounterAt(e, index) : e))
  }

  // ---------- temporizadores ----------

  function start(id: string, nowMs = Date.now()): boolean {
    return change(id, (e) => (e.type === 'timer' ? startTimer(e, nowMs) : e))
  }

  function pause(id: string, nowMs = Date.now()): boolean {
    return change(id, (e) => (e.type === 'timer' ? pauseTimer(e, nowMs) : e))
  }

  /** Se llama en cada pulso de la pantalla. Devuelve los temporizadores que acaban de terminar (para mostrar el aviso). */
  function tick(nowMs = Date.now()): string[] {
    const finished: string[] = []
    for (const element of table.value?.elements ?? []) {
      if (element.type !== 'timer' || element.status !== 'running') continue
      const next = tickTimer(plain(element), nowMs)
      if (next.status === 'finished') {
        finished.push(element.id)
        replace(next)
      }
    }
    return finished
  }

  // ---------- historial ----------

  async function clearTableHistory(): Promise<void> {
    if (!table.value) return
    await clearHistory(getDb(), table.value.id)
    history.value = []
  }

  return {
    table, mode, history, saveError, dirty, removed, rollAllAnimation,
    load, loadQuick, close, flush,
    rename, setMode,
    addElement, updateElement, removeElement, undoRemoveElement, moveElement, toggleEnabled, toggleModifier, copyElementsTo,
    roll, rollEverything, resetElement, resetAll,
    step, setCounter, resetCounterAtIndex, start, pause, tick,
    clearTableHistory,
  }
})
