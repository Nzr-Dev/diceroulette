<script setup lang="ts">
import { DEFAULT_HIGHLIGHT_COLORS } from '#shared/schemas'

/** Preferencias de este dispositivo: colores del brillo de los dados. No se envían a la cuenta. */
const open = useState('settings-open', () => false)
const { t } = useI18n()
const store = useSettingsStore()
const colors = computed(() => store.settings.highlightColors)

function change(key: 'critical' | 'fumble' | 'winner', value: string | null) {
  void store.update({ highlightColors: { ...colors.value, [key]: value } })
}
function reset() {
  void store.update({ highlightColors: { ...DEFAULT_HIGHLIGHT_COLORS } })
}
const isDefault = computed(
  () =>
    colors.value.critical === DEFAULT_HIGHLIGHT_COLORS.critical &&
    colors.value.fumble === DEFAULT_HIGHLIGHT_COLORS.fumble &&
    colors.value.winner === DEFAULT_HIGHLIGHT_COLORS.winner,
)
</script>

<template>
  <!-- También se abre desde el editor de elementos (un panel lateral): debe quedar por encima de él. -->
  <UModal v-model:open="open" :title="t('settings.title')" :description="t('settings.description')" :ui="{ overlay: 'z-[60]', content: 'z-[60]' }">
    <template #body>
      <div class="space-y-5">
        <h3 class="font-semibold">{{ t('settings.highlights') }}</h3>

        <div class="flex items-center justify-between gap-3">
          <span>{{ t('settings.critical') }}</span>
          <EditorColorInput :model-value="colors.critical" :label="t('settings.critical')" @update:model-value="(v: string) => change('critical', v)" />
        </div>
        <div class="flex items-center justify-between gap-3">
          <span>{{ t('settings.fumble') }}</span>
          <EditorColorInput :model-value="colors.fumble" :label="t('settings.fumble')" @update:model-value="(v: string) => change('fumble', v)" />
        </div>
        <div class="flex items-center justify-between gap-3">
          <span>{{ t('settings.winner') }}</span>
          <div class="flex items-center gap-2">
            <UButton v-if="colors.winner" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" :label="t('settings.winnerAuto')" @click="change('winner', null)" />
            <span v-else class="text-sm text-muted">{{ t('settings.winnerAuto') }}</span>
            <EditorColorInput :model-value="colors.winner ?? '#ffffff'" :label="t('settings.winner')" @update:model-value="(v: string) => change('winner', v)" />
          </div>
        </div>
        <p class="text-sm text-muted">{{ t('settings.winnerHelp') }}</p>

        <div class="flex items-center justify-between gap-3">
          <UButton color="neutral" variant="outline" icon="i-lucide-rotate-ccw" :label="t('settings.reset')" :disabled="isDefault" @click="reset" />
          <p class="text-sm text-muted">{{ t('settings.deviceNote') }}</p>
        </div>
      </div>
    </template>
  </UModal>
</template>
