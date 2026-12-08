import Dexie, { type EntityTable } from 'dexie'
import type { GameTable, HistoryEntry, Settings } from '#shared/schemas'

/** Metadatos de sincronización de una tabla. Se mantienen aparte para que nunca se exporten con ella. */
export interface TableMeta {
  id: string
  /** Número de revisión asignado por el servidor en la última sincronización. Null si nunca se sincronizó. */
  serverRevision: number | null
  /** Indica si la tabla cambió en este dispositivo desde la última sincronización. */
  dirty: boolean
}

/** Estado de sincronización de este dispositivo con la cuenta. Solo hay una fila, con la clave 'sync'. */
export interface SyncStateRow {
  key: 'sync'
  /** Cuenta con la que se sincronizó este dispositivo por última vez. */
  userId: string
  /** Revisión más alta recibida del servidor. */
  cursor: number
}

export type HistoryRow = HistoryEntry & { id: number }
export interface SettingsRow {
  key: 'settings'
  value: Partial<Settings>
}

/** Base de datos local (IndexedDB). Todo funciona sin una cuenta. */
export class DiceRouletteDb extends Dexie {
  // `tables` ya es una propiedad de Dexie, por eso se usa `gameTables`.
  gameTables!: EntityTable<GameTable, 'id'>
  tableMeta!: EntityTable<TableMeta, 'id'>
  history!: EntityTable<HistoryRow, 'id'>
  settings!: EntityTable<SettingsRow, 'key'>
  syncState!: EntityTable<SyncStateRow, 'key'>

  constructor(name = 'diceroulette') {
    super(name)
    this.version(1).stores({
      gameTables: 'id, updatedAt, deletedAt',
      tableMeta: 'id',
      history: '++id, [tableId+id]',
      settings: 'key',
    })
    // Versión 2: estado de sincronización (cursor de la cuenta). Los datos existentes no se modifican.
    this.version(2).stores({
      gameTables: 'id, updatedAt, deletedAt',
      tableMeta: 'id',
      history: '++id, [tableId+id]',
      settings: 'key',
      syncState: 'key',
    })
  }
}
