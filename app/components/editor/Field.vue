<script setup lang="ts">
/** A form field with its help: a «?» next to the label, or the text under the field when «Show help» is on. */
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
