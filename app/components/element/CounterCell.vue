<script setup lang="ts">
import { counterColor, counterValueAt, reachedAlerts } from '#shared/engine'
import type { CounterElement } from '#shared/schemas'

/** Un contador (número con − y +). Un elemento con varios contadores muestra una celda para cada uno. */
const props = defineProps<{ element: CounterElement; index: number; compact?: boolean }>()
const { t, locale } = useI18n()
const store = useTableStore()

const up = useHoldRepeat((m) => store.step(props.element.id, 1, m, props.index))
const down = useHoldRepeat((m) => store.step(props.element.id, -1, m, props.index))

const value = computed(() => counterValueAt(props.element, props.index))
const numberColor = computed(() => counterColor({ ...props.element, value: value.value }))
const alerts = computed(() => reachedAlerts(props.element, props.index))
const text = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 4 }).format(value.value))

const editing = ref(false)
const draft = ref(0)
function openEditor() {
  draft.value = value.value
  editing.value = true
}
function apply() {
  store.setCounter(props.element.id, Number(draft.value), props.index)
  editing.value = false
}
</script>

<template>
  <div class="select-none" :class="compact ? 'flex flex-col items-center gap-2 rounded-lg border border-default p-2' : 'space-y-3'">
    <div class="flex items-center justify-center gap-3" :class="compact ? 'flex-col' : ''">
      <button
        v-if="compact"
        type="button"
        data-testid="counter-value"
        class="w-full text-center text-5xl font-bold tabular-nums rounded-lg focus-visible:outline-2 outline-info truncate"
        :style="numberColor ? { color: numberColor } : undefined"
        :aria-label="t('play.setValue')"
        :disabled="!element.enabled"
        @click="openEditor"
      >
        {{ text }}
      </button>
      <div class="flex items-center justify-center gap-3">
        <UButton
          icon="i-lucide-minus"
          :size="compact ? 'lg' : 'xl'"
          color="neutral"
          variant="outline"
          class="justify-center touch-manipulation"
          :class="compact ? 'size-12' : 'size-16'"
          :aria-label="t('element.decrease')"
          :disabled="!element.enabled"
          @pointerdown.prevent="down.start"
          @pointerup="down.stop"
          @pointerleave="down.stop"
          @pointercancel="down.stop"
          @keydown.enter.space.prevent="store.step(element.id, -1, 1, index)"
          @contextmenu.prevent
        />
        <button
          v-if="!compact"
          type="button"
          data-testid="counter-value"
          class="min-w-28 text-center text-6xl font-bold tabular-nums rounded-lg focus-visible:outline-2 outline-info"
          :style="numberColor ? { color: numberColor } : undefined"
          :aria-label="t('play.setValue')"
          :disabled="!element.enabled"
          @click="openEditor"
        >
          {{ text }}
        </button>
        <UButton
          icon="i-lucide-plus"
          :size="compact ? 'lg' : 'xl'"
          color="neutral"
          variant="outline"
          class="justify-center touch-manipulation"
          :class="compact ? 'size-12' : 'size-16'"
          :aria-label="t('element.increase')"
          :disabled="!element.enabled"
          @pointerdown.prevent="up.start"
          @pointerup="up.stop"
          @pointerleave="up.stop"
          @pointercancel="up.stop"
          @keydown.enter.space.prevent="store.step(element.id, 1, 1, index)"
          @contextmenu.prevent
        />
      </div>
    </div>

    <div v-if="compact || alerts.length" class="flex flex-wrap items-center justify-center gap-2">
      <UBadge
        v-for="alert in alerts"
        :key="alert.id"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :label="alert.message || String(alert.value)"
      />
      <UButton v-if="compact" size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" :label="t('element.reset')" @click="store.resetCounterAtIndex(element.id, index)" />
    </div>

    <UModal v-model:open="editing" :title="t('play.setValue')">
      <template #body>
        <UInputNumber v-model="draft" :step="element.step" class="w-full" @keydown.enter="apply" />
      </template>
      <template #footer>
        <div class="flex gap-2 w-full justify-end">
          <UButton color="neutral" variant="outline" :label="t('play.cancel')" @click="editing = false" />
          <UButton :label="t('play.apply')" @click="apply" />
        </div>
      </template>
    </UModal>
  </div>
</template>
