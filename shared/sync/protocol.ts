import { z } from 'zod'
import { idSchema } from '../schemas/common'
import { tableSchema, type GameTable } from '../schemas/table'

/**
 * Protocolo de sincronización entre un dispositivo y el servidor.
 *
 * - El servidor mantiene UN contador por cuenta. Cada vez que se guarda una tabla, recibe el siguiente
 *   número como `revision`. Un dispositivo recuerda el número más alto que ha visto (`cursor`),
 *   así que «¿qué ha cambiado desde la última vez que pregunté?» equivale a «revision > cursor».
 * - Un dispositivo envía la última revisión que vio de cada tabla (`baseRevision`). Si el servidor tiene una
 *   más reciente, alguien modificó primero la tabla: hay un conflicto.
 * - Los conflictos nunca provocan pérdida de datos: prevalece la versión del servidor y el dispositivo conserva la suya como copia.
 */

/** Número máximo de tablas que un dispositivo envía en una solicitud (el cuerpo de la solicitud también tiene un límite de tamaño). */
export const MAX_CHANGES_PER_REQUEST = 20
/** Número máximo de tablas que devuelve el servidor en una respuesta; el dispositivo vuelve a preguntar mientras `hasMore` sea true. */
export const MAX_REMOTE_PER_RESPONSE = 20

export const changeSchema = z.object({
  id: idSchema,
  /** Revisión de esta tabla que el dispositivo vio por última vez, o null si nunca la sincronizó. */
  baseRevision: z.number().int().nonnegative().nullable(),
  /** La tabla como JSON. El servidor la vuelve a validar; una tabla eliminada incluye `deletedAt`. */
  table: z.unknown(),
})
export type Change = z.infer<typeof changeSchema>

export const syncRequestSchema = z.object({
  cursor: z.number().int().nonnegative(),
  changes: z.array(changeSchema).max(MAX_CHANGES_PER_REQUEST),
})
export type SyncRequest = z.infer<typeof syncRequestSchema>

export type ConflictReason =
  /** El servidor tiene una versión más reciente. */
  | 'stale'
  /** La tabla supera el límite de tamaño por tabla. */
  | 'tooBig'
  /** La cuenta superaría su límite de almacenamiento. */
  | 'quota'
  /** La tabla no es válida. */
  | 'invalid'

export interface RemoteTable {
  revision: number
  table: GameTable
}

export type SyncResponse = {
  /** Tablas aceptadas por el servidor, con su nueva revisión. */
  applied: { id: string; revision: number }[]
  /** Tablas que el servidor no aceptó. En el caso de `stale`, `server` es la versión que prevaleció. */
  conflicts: { id: string; reason: ConflictReason; server?: RemoteTable }[]
  /** Tablas modificadas en el servidor desde el cursor (no se repiten las que se acaban de aplicar). */
  remote: RemoteTable[]
  /** Nuevo cursor que se enviará la próxima vez. */
  cursor: number
  /** True si quedan más cambios por descargar: vuelve a preguntar. */
  hasMore: boolean
}

export { tableSchema }
