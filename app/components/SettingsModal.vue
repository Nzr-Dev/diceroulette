<script setup lang="ts">
import { DEFAULT_HIGHLIGHT_COLORS } from '#shared/schemas'

/** Preferences of this device: glow colors of the dice. They are not sent to the account. */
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
  <UModal v-model:open="open" :title="t('settings.title')" :description="t('settings.description')">
    <template #body>
      <div class="space-y-5">
        <h3 class="font-semibold">{{ t('settings.highlights') }}</h3>

        <div class="flex items-center justify-between gap-3">
          <label for="set-critical">{{ t('settings.critical') }}</label>
          <input id="set-critical" type="color" :value="colors.critical" class="h-9 w-12 rounded border border-default bg-transparent p-0.5 cursor-pointer" @input="change('critical', ($event.target as HTMLInputElement).value)" />
        </div>
        <div class="flex items-center justify-between gap-3">
          <label for="set-fumble">{{ t('settings.fumble') }}</label>
          <input id="set-fumble" type="color" :value="colors.fumble" class="h-9 w-12 rounded border border-default bg-transparent p-0.5 cursor-pointer" @input="change('fumble', ($event.target as HTMLInputElement).value)" />
        </div>
        <div class="flex items-center justify-between gap-3">
          <label for="set-winner">{{ t('settings.winner') }}</label>
          <div class="flex items-center gap-2">
            <UButton v-if="colors.winner" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" :label="t('settings.winnerAuto')" @click="change('winner', null)" />
            <span v-else class="text-sm text-muted">{{ t('settings.winnerAuto') }}</span>
            <input id="set-winner" type="color" :value="colors.winner ?? '#ffffff'" class="h-9 w-12 rounded border border-default bg-transparent p-0.5 cursor-pointer" @input="change('winner', ($event.target as HTMLInputElement).value)" />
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
