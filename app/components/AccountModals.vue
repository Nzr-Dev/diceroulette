<script setup lang="ts">
/** Ventana de inicio de sesión y confirmación de «eliminar cuenta». Se incluyen una sola vez, en el encabezado. */
const { t } = useI18n()
const localePath = useLocalePath()
const { busy, signInOpen, deleteOpen, signIn, deleteAccount } = useAccount()
</script>

<template>
  <UModal v-model:open="signInOpen" :title="t('account.title')" :description="t('account.intro')">
    <template #body>
      <div class="space-y-4">
        <UButton block size="lg" icon="i-lucide-log-in" color="neutral" variant="outline" :loading="busy" :label="t('account.signIn')" @click="signIn" />
        <p class="text-sm text-muted">
          {{ t('account.modalLinks') }}
          <NuxtLink :to="localePath('/privacy')" class="underline underline-offset-2" @click="signInOpen = false">{{ t('footer.privacy') }}</NuxtLink>
          ·
          <NuxtLink :to="localePath('/terms')" class="underline underline-offset-2" @click="signInOpen = false">{{ t('footer.terms') }}</NuxtLink>
        </p>
      </div>
    </template>
  </UModal>

  <UModal v-model:open="deleteOpen" :title="t('account.deleteAccount')" :description="t('account.deleteConfirm')">
    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <UButton color="neutral" variant="outline" :label="t('play.cancel')" @click="deleteOpen = false" />
        <UButton color="error" icon="i-lucide-user-x" :loading="busy" :label="t('account.deleteAccount')" @click="deleteAccount" />
      </div>
    </template>
  </UModal>
</template>
