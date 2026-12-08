<script setup lang="ts">
import { FLAGS } from '~/utils/flags'

/** Bandera circular de un idioma. Es decorativa: el nombre del idioma siempre aparece junto a ella. */
const props = defineProps<{ code: string }>()
const body = computed(() => FLAGS[props.code] ?? '')
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- el SVG procede de una constante propia, no del usuario -->
  <svg v-if="body" viewBox="0 0 512 512" class="size-5 shrink-0 rounded-full" aria-hidden="true" focusable="false" v-html="body" />
  <UIcon v-else name="i-lucide-languages" class="size-5 shrink-0" />
</template>
