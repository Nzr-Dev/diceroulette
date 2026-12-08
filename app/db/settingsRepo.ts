import { settingsSchema, type Settings } from '#shared/schemas'
import type { DiceRouletteDb } from './database'

/** Preferencias de este dispositivo. Los valores incorrectos o ausentes vuelven a los valores predeterminados. */
export async function getSettings(db: DiceRouletteDb): Promise<Settings> {
  const row = await db.settings.get('settings')
  const parsed = settingsSchema.safeParse(row?.value ?? {})
  return parsed.success ? parsed.data : settingsSchema.parse({})
}

export async function updateSettings(db: DiceRouletteDb, changes: Partial<Settings>): Promise<Settings> {
  const next = settingsSchema.parse({ ...(await getSettings(db)), ...changes })
  await db.settings.put({ key: 'settings', value: next })
  return next
}
