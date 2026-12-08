import { createAuthClient } from 'better-auth/vue'

/** Parte de Better Auth que se ejecuta en el navegador. Se comunica con /api/auth/* en el mismo sitio. Úsala solo en el cliente. */
export const authClient = createAuthClient()
