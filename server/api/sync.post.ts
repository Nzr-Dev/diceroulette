import { syncRequestSchema, applySync } from '#shared/sync'
import { useAuth } from '../utils/auth'
import { usePrisma } from '../utils/prisma'
import { createPrismaSyncStore } from '../utils/syncStore'
import { createRateLimiter } from '../utils/rateLimit'

/** Vercel rechaza cuerpos de más de 4,5 MB; mantente por debajo y responde claramente. */
const MAX_BODY_BYTES = 4_000_000

/** Una sincronización normal requiere unas pocas solicitudes; una primera carga grande puede necesitar hasta cien. Esto solo detiene los bucles. */
const limiter = createRateLimiter(150, 60_000)

export default defineEventHandler(async (event) => {
  // La identidad de quien solicita se obtiene únicamente de la cookie de sesión, nunca del cuerpo.
  const session = await useAuth().api.getSession({ headers: event.headers })
  if (!session) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })

  if (!(getRequestHeader(event, 'content-type') ?? '').includes('application/json')) {
    throw createError({ statusCode: 415, statusMessage: 'Expected JSON' })
  }
  if (!limiter.allow(session.user.id)) throw createError({ statusCode: 429, statusMessage: 'Too many requests' })

  // Comprueba primero el tamaño declarado y luego el tamaño real de lo leído (el encabezado puede faltar o ser incorrecto).
  const length = Number(getRequestHeader(event, 'content-length') ?? 0)
  if (length > MAX_BODY_BYTES) throw createError({ statusCode: 413, statusMessage: 'Request too big' })
  const raw = (await readRawBody(event, 'utf8')) ?? ''
  if (raw.length > MAX_BODY_BYTES) throw createError({ statusCode: 413, statusMessage: 'Request too big' })
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid request' })
  }

  const parsed = syncRequestSchema.safeParse(body)
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Invalid request' })

  return applySync(createPrismaSyncStore(usePrisma()), session.user.id, parsed.data)
})
