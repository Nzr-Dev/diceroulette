import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

// La línea de comandos de Prisma (migrate, generate) usa la dirección DIRECTA de Neon (sin «-pooler»).
// La aplicación usa la dirección agrupada (DATABASE_URL) mediante el adaptador de controlador en server/utils/prisma.ts.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL_UNPOOLED'),
  },
})
