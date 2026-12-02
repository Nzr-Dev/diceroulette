<script setup lang="ts">
/** Small «?» that opens a short explanation of one setting. */
defineProps<{ id: string }>()
const { t } = useI18n()
</script>

<template>
  <UPopover :content="{ side: 'bottom', align: 'start' }">
    <UButton icon="i-lucide-circle-help" size="xs" color="neutral" variant="ghost" class="-my-1" :aria-label="t('fieldHelp.what')" :title="t('fieldHelp.what')" />
    <template #content>
      <p class="max-w-72 p-3 text-sm">{{ t(`fieldHelp.${id}`) }}</p>
    </template>
  </UPopover>
</template>
