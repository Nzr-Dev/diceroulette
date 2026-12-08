import { injectAnalytics } from '@vercel/analytics/nuxt/runtime'

/**
 * Estadísticas de visitas con Vercel Web Analytics: sin cookies, sin datos guardados en el navegador y solo
 * datos agregados (consulta la página de privacidad). No hace nada durante el desarrollo, solo en el sitio publicado.
 * También registra los cambios de página dentro de la aplicación.
 */
export default defineNuxtPlugin(() => {
  injectAnalytics({
    // Las tablas compartidas viajan en la parte del enlace que sigue a «#». Nunca envíes eso (ni ninguna consulta) a las estadísticas.
    beforeSend: (event) => {
      const url = new URL(event.url)
      url.hash = ''
      url.search = ''
      return { ...event, url: url.toString() }
    },
  })
})
