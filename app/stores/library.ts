import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { GameTable } from '#shared/schemas'
import {
  createTable, deleteTable, duplicateTable, exportTable, importTable, listDeletedTables, listTables,
  purgeDeletedTables, renameTable, undoDeleteTable, type SaveResult,
} from '../db'
import { getDb } from './context'

/** La biblioteca: lista de tablas de este dispositivo. */
export const useLibraryStore = defineStore('library', () => {
  const tables = ref<GameTable[]>([])
  const trash = ref<GameTable[]>([])
  /** Estado de sincronización de cada tabla: si llegó a la cuenta y si hay cambios pendientes de enviar. */
  const meta = ref<Record<string, { serverRevision: number | null; dirty: boolean }>>({})
  /** Última tabla eliminada, para que el botón «Deshacer» sepa cuál recuperar. */
  const lastDeletedId = ref<string | null>(null)

  async function load(): Promise<void> {
    const db = getDb()
    await purgeDeletedTables(db)
    tables.value = await listTables(db)
    trash.value = await listDeletedTables(db)
    meta.value = Object.fromEntries((await db.tableMeta.toArray()).map((m) => [m.id, { serverRevision: m.serverRevision, dirty: m.dirty }]))
  }

  async function run(action: () => Promise<SaveResult>): Promise<SaveResult> {
    const result = await action()
    await load()
    return result
  }

  const create = (name: string) => run(() => createTable(getDb(), name))
  const duplicate = (id: string, name: string) => run(() => duplicateTable(getDb(), id, { name }))
  const importFromText = (text: string) => run(() => importTable(getDb(), text))
  const rename = (id: string, name: string) => run(() => renameTable(getDb(), id, name))
  const exportJson = (id: string) => exportTable(getDb(), id)

  async function remove(id: string): Promise<boolean> {
    const done = await deleteTable(getDb(), id)
    if (done) lastDeletedId.value = id
    await load()
    return done
  }

  /** «Deshacer» la última eliminación o recuperar una tabla concreta de la papelera. */
  async function undoRemove(id: string | null = lastDeletedId.value): Promise<boolean> {
    if (!id) return false
    const done = await undoDeleteTable(getDb(), id)
    if (done && id === lastDeletedId.value) lastDeletedId.value = null
    await load()
    return done
  }

  return { tables, trash, meta, lastDeletedId, load, create, duplicate, importFromText, rename, exportJson, remove, undoRemove }
})
