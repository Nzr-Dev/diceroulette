import { DiceRouletteDb } from './database'

export * from './database'
export * from './tablesRepo'
export * from './historyRepo'
export * from './settingsRepo'

let instance: DiceRouletteDb | undefined

/** Única base de datos de la aplicación. IndexedDB solo existe en el navegador, así que debe llamarse en el cliente. */
export function useDb(): DiceRouletteDb {
  instance ??= new DiceRouletteDb()
  return instance
}
