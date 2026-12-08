import { LIMITS, jsonSizeBytes, parseTable, type GameTable } from '../schemas'
import {
  MAX_REMOTE_PER_RESPONSE,
  type ConflictReason,
  type RemoteTable,
  type SyncRequest,
  type SyncResponse,
} from './protocol'

/** Una tabla almacenada. `sizeBytes` es lo que cuenta para el límite de la cuenta. */
export interface StoredTable {
  id: string
  revision: number
  sizeBytes: number
  table: GameTable
}

/**
 * Lo que la lógica de sincronización necesita de la base de datos. La implementación real (Prisma + Postgres) y la
 * que se usa en memoria en las pruebas implementan esta misma interfaz.
 * Cada llamada dentro de `transaction` debe ver un estado coherente.
 */
export interface SyncTx {
  /** La tabla con este identificador si pertenece a la cuenta. `taken` es true si existe, pero pertenece a otra persona. */
  getTable(userId: string, id: string): Promise<{ stored: StoredTable | null; taken: boolean }>
  /** Bytes totales almacenados por la cuenta, incluidas las tablas eliminadas. */
  totalBytes(userId: string): Promise<number>
  /** Siguiente número del contador de la cuenta (lo incrementa). */
  nextRevision(userId: string): Promise<number>
  /** Valor actual del contador de la cuenta. */
  currentRevision(userId: string): Promise<number>
  putTable(userId: string, stored: StoredTable): Promise<void>
  /** Tablas con revision > cursor, ordenadas por revisión, hasta un máximo de `limit`. */
  listSince(userId: string, cursor: number, limit: number): Promise<StoredTable[]>
  /** Elimina definitivamente las tablas borradas antes de `before` (fecha ISO). */
  purgeDeleted(userId: string, before: string): Promise<void>
}

export interface SyncStore {
  /**
   * Ejecuta `fn` como una transacción para esta cuenta. El almacenamiento debe bloquear primero la cuenta, para que dos
   * sincronizaciones de la misma cuenta se ejecuten una después de otra (de lo contrario, ambas podrían superar la comprobación
   * de conflictos y una sobrescribiría silenciosamente a la otra).
   */
  transaction<T>(userId: string, fn: (tx: SyncTx) => Promise<T>): Promise<T>
}

/** Días que se conserva una tabla eliminada en el servidor (igual que en la papelera local). */
export const SERVER_TRASH_DAYS = 30

/**
 * Gestiona una solicitud de sincronización de una cuenta. Quien llama debe haber comprobado quién es el usuario:
 * `userId` nunca se obtiene del cuerpo de la solicitud.
 */
export async function applySync(
  store: SyncStore,
  userId: string,
  request: SyncRequest,
  now: Date = new Date(),
): Promise<SyncResponse> {
  return store.transaction(userId, async (tx) => {
    await tx.purgeDeleted(userId, new Date(now.getTime() - SERVER_TRASH_DAYS * 86_400_000).toISOString())

    const applied: SyncResponse['applied'] = []
    const conflicts: SyncResponse['conflicts'] = []
    let total = await tx.totalBytes(userId)

    for (const change of request.changes) {
      const reject = (reason: ConflictReason, server?: RemoteTable) => conflicts.push({ id: change.id, reason, server })

      const parsed = parseTable(change.table)
      if (!parsed.success) {
        // El único error que no es «inválido» es que una tabla sea demasiado grande.
        reject(/too big|bytes|limit/i.test(parsed.error) ? 'tooBig' : 'invalid')
        continue
      }
      const table = parsed.data
      // La tabla rápida es un espacio provisional de cada dispositivo: nunca se envía al servidor.
      if (table.id !== change.id || table.isQuick) {
        reject('invalid')
        continue
      }

      const { stored, taken } = await tx.getTable(userId, change.id)
      if (taken) {
        // El identificador pertenece a otra cuenta. No lo reveles: simplemente rechaza la solicitud.
        reject('invalid')
        continue
      }
      if (stored && stored.revision !== change.baseRevision) {
        reject('stale', { revision: stored.revision, table: stored.table })
        continue
      }

      const sizeBytes = jsonSizeBytes(table)
      if (sizeBytes > LIMITS.maxTableBytes) {
        reject('tooBig')
        continue
      }
      const newTotal = total - (stored?.sizeBytes ?? 0) + sizeBytes
      if (newTotal > LIMITS.maxAccountBytes && sizeBytes > (stored?.sizeBytes ?? 0)) {
        // Superar el límite solo impide aumentar el tamaño: siempre se permite reducirlo o eliminar datos.
        reject('quota')
        continue
      }

      const revision = await tx.nextRevision(userId)
      await tx.putTable(userId, { id: table.id, revision, sizeBytes, table })
      total = newTotal
      applied.push({ id: table.id, revision })
    }

    const appliedIds = new Set(applied.map((a) => a.id))
    const page = await tx.listSince(userId, request.cursor, MAX_REMOTE_PER_RESPONSE + 1)
    const hasMore = page.length > MAX_REMOTE_PER_RESPONSE
    const slice = page.slice(0, MAX_REMOTE_PER_RESPONSE)
    const remote = slice.filter((s) => !appliedIds.has(s.id)).map((s) => ({ revision: s.revision, table: s.table }))
    const cursor = hasMore ? slice[slice.length - 1]!.revision : Math.max(request.cursor, await tx.currentRevision(userId))

    return { applied, conflicts, remote, cursor, hasMore }
  })
}
