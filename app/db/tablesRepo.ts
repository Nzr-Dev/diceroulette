import { LIMITS, parseTable, type GameTable } from '#shared/schemas'
import { copyTable } from '#shared/tables'
import type { DiceRouletteDb } from './database'
import { deleteHistory } from './historyRepo'

type NewId = () => string
const defaultNewId: NewId = () => globalThis.crypto.randomUUID()

/**
 * A las tablas guardadas por una versión anterior les faltan los campos añadidos después (interruptores de modificadores, reglas de color…).
 * Al leerlas, pasan por el esquema, que completa los valores predeterminados. Si una tabla no
 * lo supera, se devuelve tal cual para no perder nada.
 */
function upgraded(table: GameTable): GameTable {
  const parsed = parseTable(table)
  return parsed.success ? parsed.data : table
}

export type SaveResult = { ok: true; table: GameTable } | { ok: false; error: string }

/** Días durante los que se puede recuperar una tabla eliminada antes de borrarla definitivamente. */
export const TRASH_DAYS = 30

/**
 * Valida y guarda una tabla. Siempre pasa por el esquema (que también comprueba el límite de tamaño),
 * actualiza `updatedAt` y marca la tabla como modificada desde la última sincronización.
 */
export async function saveTable(db: DiceRouletteDb, table: GameTable, now = new Date()): Promise<SaveResult> {
  const parsed = parseTable({ ...table, updatedAt: now.toISOString() })
  if (!parsed.success) return { ok: false, error: parsed.error }
  await db.transaction('rw', db.gameTables, db.tableMeta, async () => {
    await db.gameTables.put(parsed.data)
    const meta = await db.tableMeta.get(parsed.data.id)
    await db.tableMeta.put({ id: parsed.data.id, serverRevision: meta?.serverRevision ?? null, dirty: true })
  })
  return { ok: true, table: parsed.data }
}

export async function createTable(
  db: DiceRouletteDb,
  name: string,
  options: { newId?: NewId; now?: Date; isQuick?: boolean } = {},
): Promise<SaveResult> {
  const now = (options.now ?? new Date()).toISOString()
  return saveTable(
    db,
    {
      id: (options.newId ?? defaultNewId)(),
      schemaVersion: 1,
      name,
      isQuick: options.isQuick ?? false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      elements: [],
    },
    options.now,
  )
}

/** Una tabla, o undefined si no existe o está en la papelera (salvo que se solicite). */
export async function getTable(
  db: DiceRouletteDb,
  id: string,
  options: { includeDeleted?: boolean } = {},
): Promise<GameTable | undefined> {
  const table = await db.gameTables.get(id)
  if (!table || (table.deletedAt !== null && !options.includeDeleted)) return undefined
  return upgraded(table)
}

/** La biblioteca: tablas no eliminadas ni rápidas, ordenadas por nombre. */
export async function listTables(db: DiceRouletteDb): Promise<GameTable[]> {
  const all = await db.gameTables.toArray()
  return all.filter((t) => t.deletedAt === null && !t.isQuick).map(upgraded).sort((a, b) => a.name.localeCompare(b.name))
}

/** Tablas de la papelera, empezando por la eliminada más recientemente. */
export async function listDeletedTables(db: DiceRouletteDb): Promise<GameTable[]> {
  const all = await db.gameTables.toArray()
  return all.filter((t) => t.deletedAt !== null).map(upgraded).sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))
}

/** Tabla rápida de la página de inicio: una tabla normal con una marca. Se crea la primera vez. */
export async function getQuickTable(db: DiceRouletteDb, name: string, options: { newId?: NewId; now?: Date } = {}) {
  const quick = (await db.gameTables.toArray())
    .filter((t) => t.isQuick && t.deletedAt === null)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
  if (quick) return upgraded(quick)
  const created = await createTable(db, name, { ...options, isQuick: true })
  if (!created.ok) throw new Error(created.error)
  return created.table
}

/** Mueve una tabla a la papelera. La tabla rápida no se puede eliminar. Devuelve false si no se eliminó nada. */
export async function deleteTable(db: DiceRouletteDb, id: string, now = new Date()): Promise<boolean> {
  const table = await getTable(db, id)
  if (!table || table.isQuick) return false
  const result = await saveTable(db, { ...table, deletedAt: now.toISOString() }, now)
  return result.ok
}

/** «Deshacer»: saca una tabla de la papelera. */
export async function undoDeleteTable(db: DiceRouletteDb, id: string, now = new Date()): Promise<boolean> {
  const table = await getTable(db, id, { includeDeleted: true })
  if (!table || table.deletedAt === null) return false
  const result = await saveTable(db, { ...table, deletedAt: null }, now)
  return result.ok
}

/**
 * Elimina definitivamente las tablas que llevan en la papelera más tiempo que TRASH_DAYS, junto con su historial.
 * Una tabla ya sincronizada conserva su marca hasta volver a sincronizarse, para que la eliminación llegue a los demás dispositivos.
 */
export async function purgeDeletedTables(db: DiceRouletteDb, now = new Date()): Promise<number> {
  const limit = now.getTime() - TRASH_DAYS * 86_400_000
  const old = (await db.gameTables.toArray()).filter((t) => t.deletedAt !== null && Date.parse(t.deletedAt) < limit)
  let removed = 0
  for (const table of old) {
    const meta = await db.tableMeta.get(table.id)
    const neverSynced = !meta || meta.serverRevision === null
    if (!neverSynced && meta.dirty) continue
    await db.transaction('rw', db.gameTables, db.tableMeta, db.history, async () => {
      await db.gameTables.delete(table.id)
      await db.tableMeta.delete(table.id)
      await deleteHistory(db, table.id)
    })
    removed++
  }
  return removed
}

export async function duplicateTable(
  db: DiceRouletteDb,
  id: string,
  options: { name: string; newId?: NewId; now?: Date },
): Promise<SaveResult> {
  const table = await getTable(db, id)
  if (!table) return { ok: false, error: 'Table not found' }
  return saveTable(db, copyTable(table, options), options.now)
}

/** La tabla como texto JSON, lista para descargar. */
export async function exportTable(db: DiceRouletteDb, id: string): Promise<string | undefined> {
  const table = await getTable(db, id)
  if (!table) return undefined
  return JSON.stringify({ ...table, isQuick: false, deletedAt: null }, null, 2)
}

/**
 * Importa una tabla desde texto (un archivo JSON o los datos de un enlace compartido).
 * Se comprueba el tamaño del texto ANTES de analizarlo, luego se valida con el esquema y el resultado se
 * guarda como una copia nueva con identificadores nuevos: importar nunca sobrescribe nada.
 */
export async function importTable(
  db: DiceRouletteDb,
  text: string,
  options: { newId?: NewId; now?: Date } = {},
): Promise<SaveResult> {
  if (new TextEncoder().encode(text).length > LIMITS.maxTableBytes) {
    return { ok: false, error: 'The file is too big' }
  }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'The file is not valid JSON' }
  }
  const parsed = parseTable(data)
  if (!parsed.success) return { ok: false, error: parsed.error }
  return saveTable(db, copyTable(parsed.data, options), options.now)
}

/** Se llama tras una sincronización correcta: guarda la revisión del servidor y quita la marca de cambios. */
export async function markSynced(db: DiceRouletteDb, id: string, serverRevision: number): Promise<void> {
  await db.tableMeta.put({ id, serverRevision, dirty: false })
}

/**
 * Guarda una tabla recibida del servidor exactamente como está (sin asignar un nuevo `updatedAt`) y la marca como sincronizada.
 * Se vuelve a validar: se confía en el servidor, pero un error o un formato antiguo no deben dañar los datos locales.
 */
export async function applyRemoteTable(db: DiceRouletteDb, table: unknown, serverRevision: number): Promise<SaveResult> {
  const parsed = parseTable(table)
  if (!parsed.success) return { ok: false, error: parsed.error }
  await db.transaction('rw', db.gameTables, db.tableMeta, async () => {
    await db.gameTables.put(parsed.data)
    await db.tableMeta.put({ id: parsed.data.id, serverRevision, dirty: false })
  })
  return { ok: true, table: parsed.data }
}

/** Tablas con cambios que todavía no se han subido. */
export async function listDirtyTableIds(db: DiceRouletteDb): Promise<string[]> {
  return (await db.tableMeta.filter((m) => m.dirty).primaryKeys()) as string[]
}

/** Cambia el nombre de una tabla (también de la rápida). */
export async function renameTable(db: DiceRouletteDb, id: string, name: string, now = new Date()): Promise<SaveResult> {
  const table = await getTable(db, id)
  if (!table) return { ok: false, error: 'Table not found' }
  return saveTable(db, { ...table, name: name.trim() }, now)
}
