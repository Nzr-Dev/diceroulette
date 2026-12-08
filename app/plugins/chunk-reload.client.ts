/**
 * Tras un nuevo despliegue, los archivos JavaScript antiguos desaparecen del servidor. Una página que se abrió antes
 * del despliegue puede fallar al cargar partes bajo demanda (por ejemplo, el selector de emojis) y quedarse sin responder.
 * En ese caso, recarga una vez para obtener la nueva versión. La marca evita un bucle de recargas si el problema persiste.
 */
export default defineNuxtPlugin(() => {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    try {
      const last = Number(sessionStorage.getItem('dr-chunk-reload') ?? 0)
      if (Date.now() - last < 30_000) return
      sessionStorage.setItem('dr-chunk-reload', String(Date.now()))
    } catch {
      // Sin sessionStorage no podemos evitar un bucle, así que no hacemos nada.
      return
    }
    window.location.reload()
  })
})
