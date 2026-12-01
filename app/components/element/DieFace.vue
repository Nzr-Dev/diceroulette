<script setup lang="ts">
import { readableTextColor, regularPolygonPoints, type Shape } from '#shared/engine'

/**
 * One die. Its own border (the color the player chose) is never touched: critical, fumble and winner
 * are drawn as a glow AROUND the die, so both can be seen at the same time. Each state also has an
 * icon, so the color is never the only signal.
 */
const props = withDefaults(
  defineProps<{
    label: string
    shape?: Shape
    color?: string
    borderColor?: string
    borderWidth?: number
    critical?: boolean
    fumble?: boolean
    winner?: boolean
    /** Empty die shown before the first roll, so the card keeps its size. */
    placeholder?: boolean
  }>(),
  { shape: 'square', borderWidth: 2 },
)

const polygons: Partial<Record<Shape, string>> = {
  triangle: '50,6 95,90 5,90',
  diamond: '50,4 96,50 50,96 4,50',
  pentagon: regularPolygonPoints(5),
  hexagon: regularPolygonPoints(6),
  octagon: regularPolygonPoints(8),
}

/** Active states, most important first: critical / fumble, then winner. */
const states = computed(() => {
  const list: { key: string; color: string; icon: string }[] = []
  if (props.critical) list.push({ key: 'critical', color: 'var(--ui-success)', icon: 'i-lucide-star' })
  if (props.fumble) list.push({ key: 'fumble', color: 'var(--ui-error)', icon: 'i-lucide-skull' })
  if (props.winner) list.push({ key: 'winner', color: 'var(--ui-info)', icon: 'i-lucide-trophy' })
  return list
})
// Inner glow = most important state, outer glow = the second one. One state gives a stronger single glow.
const glow = computed(() => {
  const [first, second] = states.value
  if (!first) return undefined
  const inner = `drop-shadow(0 0 2px ${first.color}) drop-shadow(0 0 3px ${first.color})`
  const outer = second ? `drop-shadow(0 0 3px ${second.color}) drop-shadow(0 0 7px ${second.color})` : `drop-shadow(0 0 7px ${first.color})`
  return `${inner} ${outer}`
})

const stroke = computed(() => props.borderColor ?? 'var(--ui-border-accented)')
const fill = computed(() => (props.placeholder ? 'transparent' : (props.color ?? 'var(--ui-bg-elevated)')))
// Text color: with a custom color pick black or white by contrast; otherwise the theme text color.
const textColor = computed(() => (props.color && !props.placeholder ? readableTextColor(props.color) : 'var(--ui-text-highlighted)'))
const fontSize = computed(() => (props.label.length <= 2 ? 40 : props.label.length <= 4 ? 28 : 18))
const shown = computed(() => (props.label.length > 8 ? `${props.label.slice(0, 7)}…` : props.label))
</script>

<template>
  <span class="relative inline-block size-14 shrink-0" :class="{ 'opacity-40': placeholder }">
    <svg viewBox="0 0 100 100" class="size-full" :style="{ filter: glow }" aria-hidden="true">
      <rect v-if="shape === 'square'" x="6" y="6" width="88" height="88" rx="12" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <circle v-else-if="shape === 'circle'" cx="50" cy="50" r="45" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <polygon v-else :points="polygons[shape]" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" stroke-linejoin="round" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <text x="50" y="52" text-anchor="middle" dominant-baseline="middle" font-weight="700" :font-size="fontSize" :fill="textColor">{{ shown }}</text>
    </svg>
    <span class="absolute -top-1 -end-1 flex gap-0.5">
      <UIcon
        v-for="state in states"
        :key="state.key"
        :name="state.icon"
        class="size-5 rounded-full bg-default p-0.5"
        :style="{ color: state.color }"
      />
    </span>
  </span>
</template>
