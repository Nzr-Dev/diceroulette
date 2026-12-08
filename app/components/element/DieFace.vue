<script setup lang="ts">
import { readableTextColor, regularPolygonPoints } from '#shared/engine'
import type { Shape } from '#shared/schemas'

/**
 * Un dado. Su propio borde (el color elegido por quien juega) nunca se modifica. Los resultados críticos y las pifias se indican con un brillo
 * ALREDEDOR del dado. El ganador recibe un anillo fino DENTRO del borde, del color del texto, para que se vea
 * también cuando el resultado es crítico.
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
    /** No alcanza la dificultad: se muestra atenuado para que destaquen los dados que sí la alcanzan. */
    dimmed?: boolean
    textColor?: string
    /** Colores del brillo (ajustes del dispositivo). El anillo del ganador sigue el color del texto si no se define `winnerColor`. */
    criticalColor?: string
    fumbleColor?: string
    winnerColor?: string | null
    /** Dado vacío que se muestra antes de la primera tirada para que la tarjeta conserve su tamaño. */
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

/** Un resultado crítico (verde) y una pifia (rojo) nunca coinciden: el dado brilla con el color correspondiente. */
const glowColor = computed(() => (props.critical ? (props.criticalColor ?? 'var(--ui-success)') : props.fumble ? (props.fumbleColor ?? 'var(--ui-error)') : undefined))
const glow = computed(() =>
  glowColor.value ? `drop-shadow(0 0 2px ${glowColor.value}) drop-shadow(0 0 3px ${glowColor.value}) drop-shadow(0 0 6px ${glowColor.value})` : undefined,
)

// El anillo tiene la misma forma, es más pequeño y rodea el centro de la figura (el centro de un triángulo está más abajo).
const ringTransform = computed(() => {
  const cy = props.shape === 'triangle' ? 62 : 50
  return `translate(50 ${cy}) scale(0.78) translate(-50 -${cy})`
})

const stroke = computed(() => props.borderColor ?? 'var(--ui-border-accented)')
const fill = computed(() => (props.placeholder ? 'transparent' : (props.color ?? 'var(--ui-bg-elevated)')))
// Color del texto: con un color personalizado, elige negro o blanco según el contraste; si no, usa el color de texto del tema.
const textColor = computed(() =>
  props.textColor && !props.placeholder ? props.textColor : props.color && !props.placeholder ? readableTextColor(props.color) : 'var(--ui-text-highlighted)',
)
const ringColor = computed(() => props.winnerColor ?? textColor.value)
const fontSize = computed(() => (props.label.length <= 2 ? 40 : props.label.length <= 4 ? 28 : 18))
const shown = computed(() => (props.label.length > 8 ? `${props.label.slice(0, 7)}…` : props.label))
</script>

<template>
  <span class="relative inline-block size-14 shrink-0" :class="{ 'opacity-40': placeholder || dimmed }">
    <svg viewBox="0 0 100 100" class="size-full" :style="{ filter: glow }" aria-hidden="true">
      <rect v-if="shape === 'square'" x="6" y="6" width="88" height="88" rx="12" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <circle v-else-if="shape === 'circle'" cx="50" cy="50" r="45" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <polygon v-else :points="polygons[shape]" :fill="fill" :stroke="stroke" :stroke-width="borderWidth" stroke-linejoin="round" :stroke-dasharray="placeholder ? '6 6' : undefined" />
      <!-- Ganador: una copia más fina de la figura, dentro del borde. -->
      <g
v-if="winner && !placeholder" 
        :transform="ringTransform" fill="none" :stroke="ringColor" stroke-width="1.8" stroke-linejoin="round">
        <rect v-if="shape === 'square'" x="6" y="6" width="88" height="88" rx="12" vector-effect="non-scaling-stroke" />
        <circle v-else-if="shape === 'circle'" cx="50" cy="50" r="45" vector-effect="non-scaling-stroke" />
        <polygon v-else :points="polygons[shape]" vector-effect="non-scaling-stroke" />
      </g>
      <text x="50" y="52" text-anchor="middle" dominant-baseline="middle" font-weight="700" :font-size="fontSize" :fill="textColor">{{ shown }}</text>
    </svg>
  </span>
</template>
