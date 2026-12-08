<script setup lang="ts">
/** Título de un grupo de ajustes, con ayuda (consulta EditorField). */
defineProps<{ title: string; helpId?: string }>()
const { t } = useI18n()
const show = useEditorHelp()
</script>

<template>
  <div>
    <h3 class="flex items-center gap-1 font-semibold">
      {{ title }}
      <EditorHelpButton v-if="helpId && !show" :id="helpId" />
    </h3>
    <p v-if="helpId && show" class="text-sm text-muted font-normal">{{ t(`fieldHelp.${helpId}`) }}</p>
  </div>
</template>
