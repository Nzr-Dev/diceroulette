import Dexie from 'dexie'
import { historyEntrySchema, LIMITS, type HistoryEntry } from '#shared/schemas'
import type { DiceRouletteDb, HistoryRow } from './database'

function rangeOf(db: DiceRouletteDb, tableId: string) {
  return db.history.where('[tableId+id]').between([tableId, Dexie.minKey], [tableId, Dexie.maxKey])
}

/**
 * Añade una línea al historial de una tabla y conserva solo las últimas `limit` líneas.
 * El historial es solo local: nunca se exporta ni se sincroniza.
 */
export async function addHistory(
  db: DiceRouletteDb,
  entry: HistoryEntry,
  limit: number = LIMITS.defaultHistoryEntries,
): Promise<void> {
  const parsed = historyEntrySchema.parse(entry)
  await db.transaction('rw', db.history, async () => {
    await db.history.add(parsed as HistoryRow)
    const keys = (await rangeOf(db, parsed.tableId).primaryKeys()) as number[]
    const extra = keys.length - limit
    if (extra > 0) await db.history.bulkDelete(keys.slice(0, extra))
  })
}

/** Primero, el más reciente. */
export async function listHistory(db: DiceRouletteDb, tableId: string, max: number = LIMITS.defaultHistoryEntries) {
  return rangeOf(db, tableId).reverse().limit(max).toArray()
}

/** Elimina todas las líneas de una tabla. */
export async function deleteHistory(db: DiceRouletteDb, tableId: string): Promise<void> {
  await rangeOf(db, tableId).delete()
}

export const clearHistory = deleteHistory
