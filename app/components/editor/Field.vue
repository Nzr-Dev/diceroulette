<script setup lang="ts">
/** Campo de formulario con ayuda: un «?» junto a la etiqueta o el texto debajo del campo cuando está activado «Mostrar ayuda». */
defineProps<{ label: string; helpId?: string }>()
const { t } = useI18n()
const show = useEditorHelp()
</script>

<template>
  <UFormField :label="label" :help="show && helpId ? t(`fieldHelp.${helpId}`) : undefined">
    <template v-if="helpId && !show" #hint><EditorHelpButton :id="helpId" /></template>
    <slot />
  </UFormField>
</template>
