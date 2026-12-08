<script setup lang="ts">
import { dieText, exclusionStatus } from '#shared/engine'
import type { DiceElement } from '#shared/schemas'

const props = defineProps<{ element: DiceElement }>()
const { t } = useI18n()
const store = useTableStore()
const player = usePlayer()
/** «Alcanzar la dificultad» no dibuja el anillo de ganador: en su lugar, atenúa los dados que fallan. */
const successWinner = computed(() => {
  const h = props.element.highlights
  return h.winner.enabled && h.winner.mode === 'success' && h.difficulty !== undefined
})
const colors = computed(() => useSettingsStore().settings.highlightColors)

const MAX_FACES_SHOWN = 60
/** Los dados empiezan a girar uno tras otro para que no se muevan todos al mismo tiempo. */
const STAGGER_MS = 35
const MAX_STAGGERED = 12
const ROLL_MS = 700

const rolling = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

const status = computed(() => exclusionStatus(props.element))
const roll = computed(() => props.element.lastRoll)
/** Cuántos dados lanza el elemento. Se obtiene del elemento, no de la última tirada, para que la tarjeta nunca cambie de tamaño. */
const diceCount = computed(() => props.element.groups.reduce((sum, g) => sum + g.count, 0))
const shownCount = computed(() => Math.min(diceCount.value, MAX_FACES_SHOWN))
const hiddenCount = computed(() => diceCount.value - shownCount.value)
const hasModifiers = computed(() => props.element.modifiers.length > 0)
const combine = computed(() => props.element.useOperation !== false)
const shownRoll = computed(() => (roll.value && !rolling.value ? roll.value : null))
/** Los dados uno por uno, como texto («5, 7, 3»). Si hay modificadores y ninguna operación, ya los incluyen. */
const individual = computed(() => shownRoll.value?.results.map(dieText).join(', ') ?? '')
/** Los mismos dados sin modificadores, solo cuando estos han cambiado algo. */
const natural = computed(() => (shownRoll.value?.results.some((die) => die.modified !== undefined) ? shownRoll.value.results.map((die) => die.label).join(', ') : ''))

function modifierText(value: number, label: string): string {
  const number = `${value >= 0 ? '+' : '−'}${Math.abs(value)}`
  return label ? `${number} ${label}` : number
}

function playAnimation() {
  if (prefersReducedMotion()) return
  clearTimeout(timer)
  rolling.value = true
  timer = setTimeout(() => (rolling.value = false), ROLL_MS + Math.min(shownCount.value, MAX_STAGGERED) * STAGGER_MS)
}

async function doRoll() {
  if (rolling.value) return
  const result = await store.roll(props.element.id, { player: player.value })
  if (result.ok) playAnimation()
}

// «Tirar todo»: todos los dados se mueven junto con el resto de la tabla.
watch(
  () => store.rollAllAnimation.n,
  () => {
    if (store.rollAllAnimation.ids.includes(props.element.id)) playAnimation()
  },
)
</script>

<template>
  <div class="mt-3 space-y-3">
    <div class="flex items-center gap-3">
      <UButton
        :label="t('element.roll')"
        icon="i-lucide-dices"
        size="lg"
        :disabled="!element.enabled || status.exhausted"
        :loading="rolling"
        @click="doRoll"
      />
      <UBadge v-if="status.remaining !== null" color="neutral" variant="subtle" :label="t('play.remaining', { n: status.remaining })" />
    </div>

    <!-- Los modificadores siempre están visibles con el nombre que les dio el usuario. Al tocarlos, se activan o desactivan. -->
    <ul v-if="hasModifiers" class="flex flex-wrap gap-2" role="group" :aria-label="t('editor.modifiers')">
      <li v-for="m in element.modifiers" :key="m.id">
        <UButton
          size="sm"
          color="neutral"
          :variant="m.enabled ? 'solid' : 'outline'"
          :icon="m.enabled ? 'i-lucide-check' : 'i-lucide-minus'"
          :class="{ 'line-through opacity-70': !m.enabled }"
          :label="modifierText(m.value, m.label)"
          :aria-pressed="m.enabled"
          @click="store.toggleModifier(element.id, m.id)"
        />
      </li>
    </ul>

    <UAlert
      v-if="status.exhausted"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('play.exhausted')"
      :actions="[{ label: t('element.reset'), icon: 'i-lucide-rotate-ccw', color: 'neutral', variant: 'outline', onClick: () => store.resetElement(element.id) }]"
    />

    <!-- El área de los dados y el resultado siempre ocupan el mismo espacio (con dados vacíos y un guion antes de la primera
         tirada), para que la tarjeta no cambie de tamaño entre tiradas. -->
    <div class="space-y-2" :role="roll ? 'status' : undefined" aria-live="polite">
      <div class="flex flex-wrap gap-2 overflow-x-clip p-2 pb-3">
        <ElementDieFace
          v-for="i in shownCount"
          :key="i"
          :class="{ 'dr-roll': rolling }"
          :style="rolling ? { animationDelay: `${Math.min(i - 1, MAX_STAGGERED) * STAGGER_MS}ms` } : undefined"
          :label="!roll || rolling ? '?' : (roll.results[i - 1]?.label ?? '?')"
          :placeholder="!roll"
          :shape="element.appearance.shape"
          :color="element.appearance.color"
          :border-color="element.appearance.borderColor"
          :border-width="element.appearance.borderWidth"
          :text-color="element.appearance.textColor"
          :critical-color="colors.critical"
          :fumble-color="colors.fumble"
          :winner-color="colors.winner"
          :critical="!!roll && !rolling && !!roll.results[i - 1]?.isCritical"
          :fumble="!!roll && !rolling && !!roll.results[i - 1]?.isFumble"
          :winner="!successWinner && !!roll && !rolling && !!roll.results[i - 1]?.isWinner"
          :dimmed="successWinner && !!roll && !rolling && !roll.results[i - 1]?.isWinner"
        />
        <span v-if="hiddenCount > 0" class="self-center text-sm text-muted">{{ t('play.more', { n: hiddenCount }) }}</span>
      </div>

      <!-- Los dados uno por uno. Siempre visibles para que la tarjeta conserve su altura. -->
      <div>
        <p class="text-xs font-medium uppercase tracking-wide text-muted">{{ t('play.results') }}</p>
        <p
          class="font-semibold tabular-nums leading-tight break-words min-h-11 flex items-center"
          :class="[combine ? 'text-xl' : 'text-3xl', { 'text-muted': !shownRoll }]"
        >
          {{ shownRoll ? individual : '—' }}
        </p>
        <!-- Solo se reserva espacio si el dado tiene modificadores; de lo contrario, la tarjeta se mantiene compacta. -->
        <p v-if="!combine && hasModifiers" class="text-sm text-muted min-h-5 truncate">
          <template v-if="natural">({{ natural }})</template>
        </p>
      </div>

      <!-- La operación aplicada siempre se nombra junto a su resultado. -->
      <div v-if="combine">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">{{ t('play.operation') }}: {{ t(`ops.${element.operation}`) }}</p>
        <div class="flex items-center gap-3 min-h-11">
          <span class="text-4xl font-bold tabular-nums leading-none" :class="{ 'text-muted': !shownRoll || shownRoll.total === null }">
            {{ shownRoll && shownRoll.total !== null ? shownRoll.total : '—' }}
          </span>
          <template v-if="shownRoll">
            <span v-if="shownRoll.error === 'divisionByZero'" class="inline-flex items-center gap-1 text-error">
              <UIcon name="i-lucide-octagon-alert" class="size-5" />{{ t('play.divisionByZero') }}
            </span>
            <span v-else-if="shownRoll.difficultyMet === true" class="inline-flex items-center gap-1 text-success font-medium">
              <UIcon name="i-lucide-circle-check" class="size-5" />{{ t('play.success') }}
            </span>
            <span v-else-if="shownRoll.difficultyMet === false" class="inline-flex items-center gap-1 text-error font-medium">
              <UIcon name="i-lucide-circle-x" class="size-5" />{{ t('play.failed') }}
            </span>
          </template>
        </div>
        <p v-if="hasModifiers" class="text-sm text-muted min-h-5 truncate">
          <template v-if="shownRoll && shownRoll.raw !== null && shownRoll.raw !== shownRoll.total">
            {{ t('play.rawResult') }}: {{ shownRoll.raw }}
          </template>
        </p>
      </div>
    </div>
  </div>
</template>
