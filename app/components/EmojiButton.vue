<script setup lang="ts">
/** Botón pequeño que abre el selector de emojis y devuelve el emoji elegido. El selector se carga la primera vez que se usa. */
const props = withDefaults(defineProps<{ label?: string }>(), { label: undefined })
const emit = defineEmits<{ select: [emoji: string] }>()
const { t } = useI18n()
const open = ref(false)
const used = ref(false)
function show() {
  used.value = true
  open.value = true
}
</script>

<template>
  <UButton icon="i-lucide-smile-plus" size="xs" color="neutral" variant="ghost" :aria-label="props.label ?? t('emoji.open')" :title="props.label ?? t('emoji.open')" @click.stop="show" />
  <LazyEmojiPicker v-if="used" v-model:open="open" @select="(e: string) => emit('select', e)" />
</template>
