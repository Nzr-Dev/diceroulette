<script setup lang="ts">
/** Muestra «Instalar» solo cuando el navegador indica que se puede instalar la aplicación. */
const { t } = useI18n()
const { $pwa } = useNuxtApp()
const toast = useToast()

// Avisa una sola vez de que ya funciona sin conexión.
watch(
  () => $pwa?.offlineReady,
  (ready) => {
    if (ready) toast.add({ title: t('pwa.offlineReady'), icon: 'i-lucide-wifi-off', color: 'success' })
  },
)
</script>

<template>
  <UButton
    v-if="$pwa?.showInstallPrompt && !$pwa?.isPWAInstalled"
    size="xs"
    color="neutral"
    variant="subtle"
    icon="i-lucide-download"
    :label="t('pwa.install')"
    @click="$pwa.install()"
  />
</template>
