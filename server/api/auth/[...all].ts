import { useAuth } from '../../utils/auth'

// Better Auth gestiona todas las solicitudes /api/auth/* (inicio de sesión, callback, sesión, cierre de sesión...).
export default defineEventHandler((event) => useAuth().handler(toWebRequest(event)))
