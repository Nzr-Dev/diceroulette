<script setup lang="ts">
import { formatClock, timerDisplayMs } from '#shared/engine'
import type { TimerElement } from '#shared/schemas'

const props = defineProps<{ element: TimerElement }>()
const { t } = useI18n()
const store = useTableStore()
const now = useNow()

// Mientras el reloj está en marcha, se vuelve a dibujar en cada fotograma para que las centésimas avancen con fluidez.
const fast = ref(Date.now())
let frame = 0
function loop() {
  fast.value = Date.now()
  frame = requestAnimationFrame(loop)
}
watch(
  () => props.element.status === 'running',
  (running) => {
    cancelAnimationFrame(frame)
    if (running && import.meta.client) loop()
    else fast.value = Date.now()
  },
  { immediate: true },
)
onBeforeUnmount(() => cancelAnimationFrame(frame))

const display = computed(() => timerDisplayMs(props.element, props.element.status === 'running' ? fast.value : now.value))
const finished = computed(() => props.element.status === 'finished')
const progress = computed(() => {
  const total = (props.element.durationSeconds ?? 0) * 1000
  return props.element.mode === 'countdown' && total > 0 ? Math.round((display.value / total) * 100) : null
})
</script>

<template>
  <div class="mt-3 space-y-3">
    <div class="flex items-center gap-3">
      <span class="text-5xl font-bold tabular-nums" :class="{ 'text-warning dr-pulse': finished }" role="timer">
        {{ formatClock(display, true, element.mode === 'countdown' ? 'ceil' : 'floor') }}
      </span>
      <span v-if="finished" role="alert" class="inline-flex items-center gap-1 text-warning font-medium">
        <UIcon name="i-lucide-bell-ring" class="size-6" />{{ t('play.timeUp') }}
      </span>
    </div>
    <UProgress v-if="progress !== null" :model-value="progress" :color="finished ? 'warning' : 'neutral'" size="sm" />
    <div class="flex items-center gap-2">
      <UButton
        v-if="element.status === 'running'"
        icon="i-lucide-pause"
        :label="t('element.pause')"
        size="lg"
        color="neutral"
        variant="outline"
        @click="store.pause(element.id)"
      />
      <UButton
        v-else
        icon="i-lucide-play"
        :label="t('element.start')"
        size="lg"
        :disabled="!element.enabled || finished"
        @click="store.start(element.id)"
      />
      <UButton icon="i-lucide-rotate-ccw" size="lg" color="neutral" variant="ghost" :aria-label="t('element.reset')" @click="store.resetElement(element.id)" />
    </div>
  </div>
</template>
