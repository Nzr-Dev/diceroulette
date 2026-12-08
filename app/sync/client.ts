import { copyTable } from '#shared/tables'
import { MAX_CHANGES_PER_REQUEST, type ConflictReason, type RemoteTable, type SyncRequest, type SyncResponse } from '#shared/sync'
import { jsonSizeBytes, type GameTable } from '#shared/schemas'
import { applyRemoteTable, saveTable, type DiceRouletteDb } from '../db'

/** Cómo se comunica la aplicación con el servidor. En la aplicación es un `fetch` a /api/sync; las pruebas proporcionan uno simulado. */
export type SyncTransport = (request: SyncRequest) => Promise<SyncResponse>

export interface SyncOptions {
  /** Nombre de la copia que conserva la versión local tras un conflicto (traducido por la aplicación). */
  conflictName: (name: string) => string
  /** Sube las tablas de este dispositivo aunque la última sincronización fuera con otra cuenta. */
  adoptLocal?: boolean
  now?: () => Date
  newId?: () => string
}

export type SyncResult =
  | {
      status: 'done'
      pushed: number
      pulled: number
      /** Copias creadas porque el dispositivo y el servidor cambiaron la misma tabla. */
      conflictCopies: number
      /** Tablas rechazadas por el servidor (demasiado grandes, por encima del límite de almacenamiento...). Se quedan en este dispositivo. */
      rejected: { id: string; reason: ConflictReason }[]
    }
  /** Este dispositivo se sincronizó por última vez con otra cuenta: pregunta al usuario qué hacer con sus tablas locales. */
  | { status: 'other-account' }

/** JSON con las claves ordenadas para que dos tablas iguales siempre produzcan el mismo texto. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/** Misma tabla, salvo por la fecha de modificación (que cambia en cada guardado). */
function sameContent(a: GameTable, b: GameTable): boolean {
  return stable({ ...a, updatedAt: '' }) === stable({ ...b, updatedAt: '' })
}

/** Máximo de bytes de tablas enviados en una solicitud (el límite del cuerpo del servidor es de unos pocos MB). */
const MAX_BATCH_BYTES = 3_000_000
const MAX_ROUNDS = 100

export async function runSync(
  db: DiceRouletteDb,
  send: SyncTransport,
  userId: string,
  options: SyncOptions,
): Promise<SyncResult> {
  const now = options.now ?? (() => new Date())
  let state = await db.syncState.get('sync')

  if (state && state.userId !== userId && !options.adoptLocal) return { status: 'other-account' }

  if (!state || state.userId !== userId) {
    // Primera sincronización con esta cuenta: el servidor aún no conoce nada de este dispositivo.
    // (La tabla rápida es un espacio provisional del dispositivo y nunca se sube.)
    state = { key: 'sync', userId, cursor: 0 }
    await db.transaction('rw', db.gameTables, db.tableMeta, db.syncState, async () => {
      for (const t of await db.gameTables.toArray()) {
        await db.tableMeta.put({ id: t.id, serverRevision: null, dirty: !t.isQuick })
      }
      await db.syncState.put(state!)
    })
  }

  const result = { status: 'done' as const, pushed: 0, pulled: 0, conflictCopies: 0, rejected: [] as { id: string; reason: ConflictReason }[] }
  /** Tablas rechazadas por el servidor en esta ejecución: no volver a enviarlas hasta la siguiente sincronización. */
  const refused = new Set<string>()

  /** Prevalece la versión del servidor; si el dispositivo tenía cambios sin enviar, se conservan en una copia. */
  async function takeServerVersion(remote: RemoteTable): Promise<void> {
    const local = await db.gameTables.get(remote.table.id)
    const meta = await db.tableMeta.get(remote.table.id)
    if (local && meta?.dirty && local.deletedAt === null && !sameContent(local, remote.table)) {
      const copy = copyTable(local, { name: options.conflictName(local.name), now: now(), newId: options.newId })
      await saveTable(db, copy, now())
      result.conflictCopies++
    }
    await applyRemoteTable(db, remote.table, remote.revision)
    result.pulled++
  }

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const dirtyIds = (await db.tableMeta.filter((m) => m.dirty && !refused.has(m.id)).primaryKeys()) as string[]
    const batch: { id: string; baseRevision: number | null; table: GameTable }[] = []
    let bytes = 0
    for (const id of dirtyIds) {
      const table = await db.gameTables.get(id)
      const meta = await db.tableMeta.get(id)
      if (!table || table.isQuick) {
        // No hay nada que enviar: quita la marca para que no permanezca como «modificada» para siempre.
        if (meta) await db.tableMeta.put({ ...meta, dirty: false })
        continue
      }
      const size = jsonSizeBytes(table)
      if (batch.length > 0 && bytes + size > MAX_BATCH_BYTES) break
      batch.push({ id, baseRevision: meta?.serverRevision ?? null, table })
      bytes += size
      if (batch.length >= MAX_CHANGES_PER_REQUEST) break
    }

    const response = await send({ cursor: state.cursor, changes: batch })

    for (const applied of response.applied) {
      const sent = batch.find((b) => b.id === applied.id)
      const current = await db.gameTables.get(applied.id)
      // Si la tabla volvió a cambiar mientras la solicitud estaba en curso, déjala marcada como modificada.
      const unchanged = !!sent && !!current && current.updatedAt === sent.table.updatedAt
      await db.tableMeta.put({ id: applied.id, serverRevision: applied.revision, dirty: !unchanged })
      result.pushed++
    }
    for (const conflict of response.conflicts) {
      if (conflict.reason === 'stale' && conflict.server) await takeServerVersion(conflict.server)
      else {
        refused.add(conflict.id)
        result.rejected.push({ id: conflict.id, reason: conflict.reason })
      }
    }
    for (const remote of response.remote) {
      const meta = await db.tableMeta.get(remote.table.id)
      if (meta?.serverRevision != null && meta.serverRevision >= remote.revision) continue
      await takeServerVersion(remote)
    }

    state = { key: 'sync', userId, cursor: response.cursor }
    await db.syncState.put(state)

    const stillDirty = (await db.tableMeta.filter((m) => m.dirty && !refused.has(m.id)).count()) > 0
    if (!response.hasMore && !stillDirty) break
  }
  return result
}
