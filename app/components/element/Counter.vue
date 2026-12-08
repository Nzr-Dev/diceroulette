<script setup lang="ts">
import type { CounterElement } from '#shared/schemas'

const props = defineProps<{ element: CounterElement }>()
const { t } = useI18n()
const store = useTableStore()

const count = computed(() => props.element.count ?? 1)
const many = computed(() => count.value > 1)
const sideways = computed(() => props.element.rotation === 90 || props.element.rotation === 270)

function rotate() {
  const next: CounterElement['rotation'] = props.element.rotation === 0 ? 180 : 0
  store.updateElement({ ...props.element, rotation: next })
}
</script>

<template>
  <div class="mt-3 space-y-3">
    <!-- Girado para quienes juegan sentados a los lados o enfrente. En horizontal necesita un contenedor cuadrado para que la tarjeta conserve su forma. -->
    <div class="relative w-full" :class="sideways ? 'aspect-square' : ''">
      <div
        data-testid="counter-body"
        class="flex items-center justify-center"
        :class="sideways ? 'absolute inset-0' : ''"
        :style="{ transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined }"
      >
        <div class="w-full" :class="many ? 'grid grid-cols-2 gap-2' : ''">
          <ElementCounterCell v-for="i in count" :key="i" :element="element" :index="i - 1" :compact="many" />
        </div>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <UButton class="ms-auto" size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" :label="many ? t('element.resetAll') : t('element.reset')" @click="store.resetElement(element.id)" />
      <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-refresh-cw" :label="t('play.rotateShort')" :title="t('play.rotate')" @click="rotate" />
    </div>
  </div>
</template>
