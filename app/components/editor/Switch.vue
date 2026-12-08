<script setup lang="ts">
/** Interruptor con ayuda (consulta EditorField). */
const model = defineModel<boolean>({ required: true })
defineProps<{ label: string; helpId?: string }>()
const { t } = useI18n()
const show = useEditorHelp()
</script>

<template>
  <div class="flex items-center gap-1">
    <USwitch v-model="model" :label="label" :description="helpId && show ? t(`fieldHelp.${helpId}`) : undefined" />
    <EditorHelpButton v-if="helpId && !show" :id="helpId" />
  </div>
</template>
