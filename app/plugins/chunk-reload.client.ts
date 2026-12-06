/**
 * After a new deploy the old JavaScript files disappear from the server. A page that was opened before
 * the deploy then fails to load parts of itself on demand (for example the emoji picker) and does nothing.
 * When that happens, reload once to get the new version. The flag stops a reload loop if the problem stays.
 */
export default defineNuxtPlugin(() => {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    try {
      const last = Number(sessionStorage.getItem('dr-chunk-reload') ?? 0)
      if (Date.now() - last < 30_000) return
      sessionStorage.setItem('dr-chunk-reload', String(Date.now()))
    } catch {
      // Without sessionStorage we cannot guard against a loop, so do nothing.
      return
    }
    window.location.reload()
  })
})
