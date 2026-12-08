import { useDb, type DiceRouletteDb } from '../db'

let override: DiceRouletteDb | undefined

/** Permite que las pruebas usen su propia base de datos. La aplicación nunca lo llama. */
export function setDb(db: DiceRouletteDb | undefined): void {
  override = db
}

export function getDb(): DiceRouletteDb {
  return override ?? useDb()
}

/** Copia simple de los datos reactivos: el motor y la base de datos nunca deben recibir proxies de Vue. */
export function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
