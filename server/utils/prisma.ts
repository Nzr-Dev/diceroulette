import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaClient } from '../generated/prisma/client'

/**
 * Un cliente de Prisma por instancia del servidor. Se comunica con Neon mediante la dirección agrupada
 * (DATABASE_URL, la que contiene «-pooler»). Nada de esto se ejecuta en el navegador.
 */
let client: PrismaClient | undefined

export function usePrisma(): PrismaClient {
  if (!client) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) throw new Error('DATABASE_URL is not set')
    client = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) })
  }
  return client
}
