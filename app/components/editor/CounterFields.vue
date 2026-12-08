<script setup lang="ts">
import { COLOR_RULE_OPERATORS, LIMITS, type CounterElement } from '#shared/schemas'

const draft = defineModel<CounterElement>({ required: true })
const { t } = useI18n()

const orNull = (v: number | null | undefined) => v ?? null

const operatorItems = computed(() => COLOR_RULE_OPERATORS.map((value) => ({ value, label: t(`editor.rule_${value}`) })))
/** Marca una regla que repite el tipo y el valor de otra anterior: entraría en conflicto, así que no está permitida. */
function clashes(index: number): boolean {
  const rule = draft.value.colorRules[index]
  return !!rule && draft.value.colorRules.some((other, i) => i < index && other.op === rule.op && other.value === rule.value)
}
function addRule() {
  if (draft.value.colorRules.length >= LIMITS.maxAlertsPerCounter) return
  // Un valor que aún no se usa, para que la nueva regla no entre en conflicto con otra.
  const used = new Set(draft.value.colorRules.filter((r) => r.op === 'eq').map((r) => r.value))
  let value = 0
  while (used.has(value)) value += 1
  draft.value.colorRules.push({ id: crypto.randomUUID(), op: 'eq', value, color: '#ef4444' })
}

function addAlert() {
  if (draft.value.alerts.length < LIMITS.maxAlertsPerCounter) draft.value.alerts.push({ id: crypto.randomUUID(), value: 0, message: '' })
}
</script>

<template>
  <div class="space-y-6">
    <section>
      <EditorField :label="t('editor.counterCount')" help-id="counterCount">
        <UInputNumber v-model="draft.count" class="w-full" :min="1" :max="LIMITS.maxCountersPerElement" :step="1" />
      </EditorField>
    </section>

    <section class="grid grid-cols-2 gap-3">
      <EditorField :label="t('editor.initial')" :help-id="'initial'">
        <UInputNumber v-model="draft.initial" :step="draft.step" />
      </EditorField>
      <EditorField :label="t('editor.step')" :help-id="'step'">
        <UInputNumber v-model="draft.step" :min="0.0001" :step="draft.allowDecimals ? 0.5 : 1" />
      </EditorField>
      <EditorField :label="t('editor.min')" :help-id="'min'">
        <UInputNumber :model-value="draft.min ?? undefined" :placeholder="t('editor.noLimit')" @update:model-value="(v: number | null | undefined) => (draft.min = orNull(v))" />
      </EditorField>
      <EditorField :label="t('editor.max')" :help-id="'max'">
        <UInputNumber :model-value="draft.max ?? undefined" :placeholder="t('editor.noLimit')" @update:model-value="(v: number | null | undefined) => (draft.max = orNull(v))" />
      </EditorField>
    </section>

    <section class="space-y-3">
      <EditorSwitch v-model="draft.allowNegative" :label="t('editor.allowNegative')" help-id="allowNegative" />
      <EditorSwitch v-model="draft.allowDecimals" :label="t('editor.allowDecimals')" help-id="allowDecimals" />
    </section>

    <section class="space-y-3">
      <EditorHeading :title="t('editor.numberColor')" help-id="numberColor" />
      <EditorColorField v-model="draft.color" :label="t('editor.baseColor')" help-id="baseColor" :default-label="t('editor.themeColor')" />
      <div v-for="(rule, i) in draft.colorRules" :key="rule.id" class="space-y-1">
        <div class="flex items-center gap-2">
          <USelect v-model="rule.op" :items="operatorItems" value-key="value" class="w-40" :aria-label="t('editor.ruleKind')" />
          <UInputNumber v-model="rule.value" class="w-28" :aria-label="t('editor.alertValue')" />
          <EditorColorInput v-model="rule.color" :label="t('editor.color')" />
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" class="ms-auto" :aria-label="t('editor.removeRule')" @click="draft.colorRules.splice(i, 1)" />
        </div>
        <p v-if="clashes(i)" role="alert" class="text-sm text-error">{{ t('editor.ruleClash') }}</p>
      </div>
      <UButton color="neutral" variant="outline" icon="i-lucide-plus" :label="t('editor.addRule')" :disabled="draft.colorRules.length >= LIMITS.maxAlertsPerCounter" @click="addRule" />
    </section>

    <section class="space-y-3">
      <EditorHeading :title="t('editor.alerts')" help-id="alerts" />
      <div v-for="(alert, i) in draft.alerts" :key="alert.id" class="flex items-center gap-2">
        <UInputNumber v-model="alert.value" class="w-28" :aria-label="t('editor.alertValue')" />
        <UInput v-model="alert.message" :placeholder="t('editor.alertMessage')" :aria-label="t('editor.alertMessage')" maxlength="100" class="flex-1 min-w-0" />
        <UButton icon="i-lucide-x" color="neutral" variant="ghost" :aria-label="t('editor.removeAlert')" @click="draft.alerts.splice(i, 1)" />
      </div>
      <UButton color="neutral" variant="outline" icon="i-lucide-plus" :label="t('editor.addAlert')" :disabled="draft.alerts.length >= LIMITS.maxAlertsPerCounter" @click="addAlert" />
    </section>
  </div>
</template>
