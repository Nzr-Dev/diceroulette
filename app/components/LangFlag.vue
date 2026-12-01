<script setup lang="ts">
import { FLAGS } from '~/utils/flags'

/** Circular flag of a language. Decorative: the language name always goes next to it. */
const props = defineProps<{ code: string }>()
const body = computed(() => FLAGS[props.code] ?? '')
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- the SVG comes from our own constant, not from the user -->
  <svg v-if="body" viewBox="0 0 512 512" class="size-5 shrink-0 rounded-full" aria-hidden="true" focusable="false" v-html="body" />
  <UIcon v-else name="i-lucide-languages" class="size-5 shrink-0" />
</template>
