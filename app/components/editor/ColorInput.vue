<script setup lang="ts">
/**
 * Color chooser: the native picker plus the color code (#RRGGBB) as text, to type, paste or copy.
 * Only a valid code changes the color.
 */
const model = defineModel<string>({ required: true })
defineProps<{ label: string }>()
const { t } = useI18n()
const toast = useToast()

const text = ref(model.value)
watch(model, (value) => (text.value = value))

/** Accepts «#abc», «abc», «#aabbcc» or «aabbcc». */
function normalize(raw: string): string | null {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(value)) return `#${[...value].map((c) => c + c).join('').toLowerCase()}`
  if (/^[0-9a-fA-F]{6}$/.test(value)) return `#${value.toLowerCase()}`
  return null
}
function onText(raw: string) {
  text.value = raw
  const valid = normalize(raw)
  if (valid) model.value = valid
}
function onBlur() {
  text.value = model.value
}
async function copy() {
  try {
    await navigator.clipboard.writeText(model.value)
    toast.add({ title: t('editor.copied'), color: 'success', icon: 'i-lucide-check' })
  } catch {
    /* clipboard blocked: the code can still be selected by hand */
  }
}
</script>

<template>
  <div class="flex items-center gap-2">
    <input
      type="color"
      :value="model"
      class="h-9 w-12 shrink-0 rounded border border-default bg-transparent p-0.5 cursor-pointer"
      :aria-label="label"
      @input="model = ($event.target as HTMLInputElement).value"
    />
    <UInput
      :model-value="text"
      class="w-32"
      maxlength="7"
      spellcheck="false"
      autocomplete="off"
      :aria-label="`${label}: ${t('editor.hexCode')}`"
      @update:model-value="onText"
      @blur="onBlur"
    >
      <template #trailing>
        <UButton icon="i-lucide-copy" size="xs" color="neutral" variant="ghost" :aria-label="t('editor.copyCode')" :title="t('editor.copyCode')" @click="copy" />
      </template>
    </UInput>
  </div>
</template>
