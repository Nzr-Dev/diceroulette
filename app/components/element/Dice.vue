<script setup lang="ts">
import { dieText, exclusionStatus } from '#shared/engine'
import type { DiceElement } from '#shared/schemas'

const props = defineProps<{ element: DiceElement }>()
const { t } = useI18n()
const store = useTableStore()
const player = usePlayer()
/** «Reach the difficulty» does not draw the winner ring: the dice that fail are faded instead. */
const successWinner = computed(() => {
  const h = props.element.highlights
  return h.winner.enabled && h.winner.mode === 'success' && h.difficulty !== undefined
})
const colors = computed(() => useSettingsStore().settings.highlightColors)

const MAX_FACES_SHOWN = 60
/** Dice that start rolling one after another, so they do not all move in sync. */
const STAGGER_MS = 35
const MAX_STAGGERED = 12
const ROLL_MS = 700

const rolling = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

const status = computed(() => exclusionStatus(props.element))
const roll = computed(() => props.element.lastRoll)
/** How many dice the element throws. It comes from the element, not from the last roll, so the card never changes size. */
const diceCount = computed(() => props.element.groups.reduce((sum, g) => sum + g.count, 0))
const shownCount = computed(() => Math.min(diceCount.value, MAX_FACES_SHOWN))
const hiddenCount = computed(() => diceCount.value - shownCount.value)
const hasModifiers = computed(() => props.element.modifiers.length > 0)
const combine = computed(() => props.element.useOperation !== false)
const shownRoll = computed(() => (roll.value && !rolling.value ? roll.value : null))
/** The dice one by one, as text («5, 7, 3»). With modifiers on and no operation, they already include the modifier. */
const individual = computed(() => shownRoll.value?.results.map(dieText).join(', ') ?? '')
/** Same dice without the modifiers, only when they changed something. */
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

// «Roll all»: every die moves together with the rest of the table.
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

    <!-- Modifiers are always visible, with the name the user gave them. A tap turns them on or off. -->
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

    <!-- The dice area and the result always take the same room (with empty dice and a dash before the first
         roll), so the card does not grow or shrink between rolls. -->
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

      <!-- The dice one by one. Always shown, so the card keeps its height. -->
      <div>
        <p class="text-xs font-medium uppercase tracking-wide text-muted">{{ t('play.results') }}</p>
        <p
          class="font-semibold tabular-nums leading-tight break-words min-h-11 flex items-center"
          :class="[combine ? 'text-xl' : 'text-3xl', { 'text-muted': !shownRoll }]"
        >
          {{ shownRoll ? individual : '—' }}
        </p>
        <!-- Only reserved when the die has modifiers, so the card stays compact otherwise. -->
        <p v-if="!combine && hasModifiers" class="text-sm text-muted min-h-5 truncate">
          <template v-if="natural">({{ natural }})</template>
        </p>
      </div>

      <!-- The operation that is being applied is always named, next to its result. -->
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
