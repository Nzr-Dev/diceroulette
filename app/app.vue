<script setup lang="ts">
const { t, locale, locales } = useI18n()
const config = useRuntimeConfig()

// Indica a los navegadores y lectores de pantalla el idioma de la página (la estructura prerenderizada no tiene atributo lang).
const current = computed(() => locales.value.find((l) => l.code === locale.value))
const lang = computed(() => current.value?.language ?? locale.value)
// El árabe y el persa se escriben de derecha a izquierda; el diseño se refleja mediante las clases lógicas (start/end).
const dir = computed<'ltr' | 'rtl'>(() => (current.value?.dir === 'rtl' ? 'rtl' : 'ltr'))

// Enlaces a la misma página en los demás idiomas y dirección canónica para los buscadores.
const localeHead = useLocaleHead({ seo: true })
useHead(() => ({
  htmlAttrs: { lang: lang.value, dir: dir.value },
  link: localeHead.value.link,
  meta: localeHead.value.meta,
}))

useSeoMeta({
  description: () => t('seo.description'),
  ogTitle: 'DiceRoulette',
  ogDescription: () => t('seo.description'),
  ogType: 'website',
  ogImage: `${config.public.siteUrl}/og.png`,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <UApp :dir="dir">
    <NuxtPwaManifest />
    <NuxtLayout><NuxtPage /></NuxtLayout>
  </UApp>
</template>
