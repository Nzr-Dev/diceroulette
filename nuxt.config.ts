// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },

  modules: ['@nuxt/eslint', '@nuxt/ui', '@pinia/nuxt', '@nuxtjs/i18n', '@vite-pwa/nuxt'],

  css: ['~/assets/css/main.css'],

  // Oscuro de forma predeterminada; se puede cambiar a claro y el navegador lo recuerda.
  colorMode: { preference: 'dark', fallback: 'dark' },

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      meta: [{ name: 'theme-color', content: '#0b0b0d' }],
    },
  },

  // La página de inicio se genera por adelantado: es la alternativa sin conexión y carga más rápido.
  routeRules: { '/': { prerender: true } },
  // Una estructura vacía de la aplicación: cualquier otra página abierta sin conexión parte de ella y la aplicación dibuja la página correspondiente.
  nitro: { prerender: { routes: ['/200.html'] } },

  // Se puede instalar y usar sin conexión. Las tablas se guardan en el dispositivo, así que, una vez
  // almacenados en caché los archivos de la aplicación, todo funciona sin conexión.
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'DiceRoulette',
      short_name: 'DiceRoulette',
      description: 'Dice, wheels, counters and timers for board games, RPGs and card games.',
      lang: 'en',
      theme_color: '#0b0b0d',
      background_color: '#0b0b0d',
      display: 'standalone',
      orientation: 'any',
      start_url: '/',
      scope: '/',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    generateSW: {
      navigateFallback: '/200.html',
      manifestTransforms: [
        (entries) => ({
          manifest: entries.map((e) => (e.url === '200' ? { ...e, url: '200.html' } : e)),
          warnings: [],
        }),
      ],
      // /api/ debe llegar al servidor: Google devuelve a la persona a /api/auth/callback/google.
      navigateFallbackDenylist: [/^\/api\//, /^\/_nuxt\//, /^\/_i18n\//, /\.\w+$/],
      // El módulo ya añade los archivos de compilación de Nuxt; aquí se añaden las traducciones.
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}', '_i18n/**/*.json'],
      cleanupOutdatedCaches: true,
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },

  // El servidor también usa la carpeta `shared/`, por eso no contiene código de Vue.
  // Dirección pública del sitio (sin barra final). Configura NUXT_PUBLIC_SITE_URL en Vercel; se usa en los enlaces de los buscadores.
  runtimeConfig: { public: { siteUrl: process.env.NUXT_PUBLIC_SITE_URL ?? 'http://localhost:3000' } },

  i18n: {
    baseUrl: process.env.NUXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    langDir: 'locales',
    vueI18n: 'i18n.config.ts',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
      { code: 'ca', language: 'ca-ES', name: 'Català', file: 'ca.json' },
      { code: 'pt-BR', language: 'pt-BR', name: 'Português (Brasil)', file: 'pt-BR.json' },
      { code: 'pt-PT', language: 'pt-PT', name: 'Português (Portugal)', file: 'pt-PT.json' },
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'it', language: 'it-IT', name: 'Italiano', file: 'it.json' },
      { code: 'pl', language: 'pl-PL', name: 'Polski', file: 'pl.json' },
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
      { code: 'uk', language: 'uk-UA', name: 'Українська', file: 'uk.json' },
      { code: 'el', language: 'el-GR', name: 'Ελληνικά', file: 'el.json' },
      { code: 'tr', language: 'tr-TR', name: 'Türkçe', file: 'tr.json' },
      { code: 'sv', language: 'sv-SE', name: 'Svenska', file: 'sv.json' },
      { code: 'da', language: 'da-DK', name: 'Dansk', file: 'da.json' },
      { code: 'nb', language: 'nb-NO', name: 'Norsk bokmål', file: 'nb.json' },
      { code: 'fi', language: 'fi-FI', name: 'Suomi', file: 'fi.json' },
      { code: 'is', language: 'is-IS', name: 'Íslenska', file: 'is.json' },
      { code: 'ko', language: 'ko-KR', name: '한국어', file: 'ko.json' },
      { code: 'eu', language: 'eu-ES', name: 'Euskara', file: 'eu.json' },
      { code: 'gl', language: 'gl-ES', name: 'Galego', file: 'gl.json' },
      { code: 'ro', language: 'ro-RO', name: 'Română', file: 'ro.json' },
      { code: 'bg', language: 'bg-BG', name: 'Български', file: 'bg.json' },
      { code: 'sr', language: 'sr-RS', name: 'Српски', file: 'sr.json' },
      { code: 'hr', language: 'hr-HR', name: 'Hrvatski', file: 'hr.json' },
      { code: 'bs', language: 'bs-BA', name: 'Bosanski', file: 'bs.json' },
      { code: 'sl', language: 'sl-SI', name: 'Slovenščina', file: 'sl.json' },
      { code: 'mk', language: 'mk-MK', name: 'Македонски', file: 'mk.json' },
      { code: 'sq', language: 'sq-AL', name: 'Shqip', file: 'sq.json' },
      { code: 'et', language: 'et-EE', name: 'Eesti', file: 'et.json' },
      { code: 'lv', language: 'lv-LV', name: 'Latviešu', file: 'lv.json' },
      { code: 'lt', language: 'lt-LT', name: 'Lietuvių', file: 'lt.json' },
      { code: 'ka', language: 'ka-GE', name: 'ქართული', file: 'ka.json' },
      { code: 'hy', language: 'hy-AM', name: 'Հայերեն', file: 'hy.json' },
      { code: 'ja', language: 'ja-JP', name: '日本語', file: 'ja.json' },
      { code: 'zh-CN', language: 'zh-CN', name: '简体中文', file: 'zh-CN.json' },
      { code: 'zh-TW', language: 'zh-TW', name: '繁體中文', file: 'zh-TW.json' },
      { code: 'id', language: 'id-ID', name: 'Bahasa Indonesia', file: 'id.json' },
      { code: 'ms', language: 'ms-MY', name: 'Bahasa Melayu', file: 'ms.json' },
      { code: 'vi', language: 'vi-VN', name: 'Tiếng Việt', file: 'vi.json' },
      { code: 'th', language: 'th-TH', name: 'ไทย', file: 'th.json' },
      { code: 'km', language: 'km-KH', name: 'ខ្មែរ', file: 'km.json' },
      { code: 'lo', language: 'lo-LA', name: 'ລາວ', file: 'lo.json' },
      { code: 'mn', language: 'mn-MN', name: 'Монгол', file: 'mn.json' },
      { code: 'kk', language: 'kk-KZ', name: 'Қазақша', file: 'kk.json' },
      { code: 'uz', language: 'uz-UZ', name: 'Oʻzbekcha', file: 'uz.json' },
      { code: 'ky', language: 'ky-KG', name: 'Кыргызча', file: 'ky.json' },
      { code: 'tk', language: 'tk-TM', name: 'Türkmençe', file: 'tk.json' },
      { code: 'hi', language: 'hi-IN', name: 'हिन्दी', file: 'hi.json' },
      { code: 'bn', language: 'bn-BD', name: 'বাংলা', file: 'bn.json' },
      { code: 'am', language: 'am-ET', name: 'አማርኛ', file: 'am.json' },
      { code: 'ar', language: 'ar', name: 'العربية', file: 'ar.json', dir: 'rtl' },
      { code: 'fa', language: 'fa-IR', name: 'فارسی', file: 'fa.json', dir: 'rtl' },
    ],
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_locale',
      redirectOn: 'root',
      fallbackLocale: 'en',
    },
  },

  vite: {
    optimizeDeps: { include: ['better-auth/vue', 'dexie', 'zod'] },
  },
})
