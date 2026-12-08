import { LIMITS, type GameTable } from '../schemas'
import { cleanElement } from '../tables'

/**
 * Las tablas se incluyen en un enlace como: JSON → deflate → base64url. Los datos van después de `#`,
 * que el navegador nunca envía a ningún servidor. La lectura tiene un límite para que un enlace
 * malicioso pequeño no pueda expandirse a varios gigabytes («bomba zip»).
 */

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, maxBytes: number): Promise<Uint8Array> {
  const writer = stream.writable.getWriter()
  // Los errores de escritura aparecen al leer, así que aquí se ignoran.
  writer.write(bytes as BufferSource).catch(() => {})
  writer.close().catch(() => {})
  const reader = stream.readable.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > maxBytes) {
      await reader.cancel()
      throw new Error('The shared data is too big')
    }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

/** La tabla, sin estado de juego, como texto para un enlace. */
export async function encodeShare(table: GameTable): Promise<string> {
  const clean = { ...table, isQuick: false, deletedAt: null, elements: table.elements.map(cleanElement) }
  const json = new TextEncoder().encode(JSON.stringify(clean))
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw'), json.length + 1024))
}

/** El texto JSON de un enlace compartido. Lanza un error si los datos están dañados o son demasiado grandes. */
export async function decodeShare(data: string): Promise<string> {
  if (data.length > LIMITS.maxTableBytes * 2) throw new Error('The shared data is too big')
  if (!/^[A-Za-z0-9_-]+$/.test(data)) throw new Error('The shared data is not valid')
  let bytes: Uint8Array
  try {
    bytes = fromBase64Url(data)
  } catch {
    throw new Error('The shared data is not valid')
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await pipe(bytes, new DecompressionStream('deflate-raw'), LIMITS.maxTableBytes))
  } catch (error) {
    if (error instanceof Error && error.message === 'The shared data is too big') throw error
    throw new Error('The shared data is not valid', { cause: error })
  }
}

/** Longitud máxima aceptable para un enlace. Las aplicaciones de mensajería pueden truncar los más largos; en ese caso, usa un archivo. */
export const MAX_SHARE_LINK_LENGTH = 8000
