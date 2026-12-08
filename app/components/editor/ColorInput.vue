<script setup lang="ts">
/**
 * Selector de color: el selector nativo y el código de color (#RRGGBB) como texto para escribir, pegar o copiar.
 * Solo un código válido cambia el color.
 */
const model = defineModel<string>({ required: true })
defineProps<{ label: string }>()
const { t } = useI18n()
const toast = useToast()

const text = ref(model.value)
watch(model, (value) => (text.value = value))

/** Acepta «#abc», «abc», «#aabbcc» o «aabbcc». */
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
    /* portapapeles bloqueado: el código aún se puede seleccionar manualmente */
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
    >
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
