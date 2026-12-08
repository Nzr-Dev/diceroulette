/** Datos de emojis: un archivo pequeño por idioma, que se carga al abrir el selector. Todo está incluido en el paquete (funciona sin conexión). */
type EmojiGroup = [string, string][] // [emoji, lowercase search text]

const loaders = import.meta.glob<EmojiGroup[]>('../assets/emoji/*.json', { import: 'default' })
const cache = new Map<string, EmojiGroup[]>()

/** Idiomas con nombres de emojis propios. Los demás (catalán, griego, turco, islandés…) usan los nombres en inglés. */
const FILE: Record<string, string> = { 'pt-PT': 'pt', 'pt-BR': 'pt' }

export async function loadEmojiGroups(locale: string): Promise<EmojiGroup[]> {
  const wanted = FILE[locale] ?? locale
  const key = loaders[`../assets/emoji/${wanted}.json`] ? wanted : 'en'
  const hit = cache.get(key)
  if (hit) return hit
  const data = await loaders[`../assets/emoji/${key}.json`]!()
  cache.set(key, data)
  return data
}

const RECENT_KEY = 'dr-emoji-recent'
const MAX_RECENT = 24

/** Últimos emojis usados, solo en este navegador. El almacenamiento puede fallar (ventana privada): en ese caso, no hay recientes. */
export function readRecentEmojis(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export function rememberEmoji(emoji: string): void {
  try {
    const next = [emoji, ...readRecentEmojis().filter((e) => e !== emoji)].slice(0, MAX_RECENT)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento: no hay nada que recordar */
  }
}
