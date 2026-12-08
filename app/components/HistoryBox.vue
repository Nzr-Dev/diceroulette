<script setup lang="ts">
import { resultsText } from '#shared/engine'
import type { RolledItem } from '#shared/schemas'
import type { HistoryRow } from '../db'

const { t, locale } = useI18n()
const store = useTableStore()
/** Identificadores de las líneas de «tirar todo» que están abiertas. */
const open = ref(new Set<number>())

function time(iso: string): string {
  return new Date(iso).toLocaleTimeString(locale.value, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function itemSummary(item: RolledItem): string {
  if (item.kind === 'wheel') return item.result.label
  return item.roll.total !== null ? String(item.roll.total) : resultsText(item.roll.results)
}

function summary(row: HistoryRow): string {
  if (row.kind === 'rollAll') return t('history.results', { n: row.items.length })
  return itemSummary(row)
}

function title(row: HistoryRow): string {
  return row.kind === 'rollAll' ? t('history.rollAll') : row.elementName
}

function toggle(id: number): void {
  const next = new Set(open.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  open.value = next
}
</script>

<template>
  <section class="space-y-2">
    <div class="flex items-center">
      <h2 class="font-semibold">{{ t('history.title') }}</h2>
      <UButton
        v-if="store.history.length"
        class="ms-auto"
        size="xs"
        color="neutral"
        variant="ghost"
        icon="i-lucide-eraser"
        :label="t('history.clear')"
        @click="store.clearTableHistory()"
      />
    </div>
    <div class="max-h-64 overflow-y-auto rounded-lg border border-default divide-y divide-default">
      <p v-if="!store.history.length" class="p-4 text-sm text-muted text-center">{{ t('history.empty') }}</p>
      <div v-for="row in store.history" :key="row.id" class="text-sm">
        <component
          :is="row.kind === 'rollAll' ? 'button' : 'div'"
          class="w-full px-3 py-2 flex items-center gap-2 text-start"
          :type="row.kind === 'rollAll' ? 'button' : undefined"
          :aria-expanded="row.kind === 'rollAll' ? open.has(row.id) : undefined"
          :aria-label="row.kind === 'rollAll' ? `${title(row)}. ${t('history.details')}` : undefined"
          @click="row.kind === 'rollAll' && toggle(row.id)"
        >
          <span class="text-muted tabular-nums shrink-0">{{ time(row.at) }}</span>
          <span class="truncate">{{ title(row) }}<span v-if="row.player" class="text-muted"> · {{ row.player }}</span></span>
          <span class="ms-auto font-semibold tabular-nums">{{ summary(row) }}</span>
          <UIcon v-if="row.kind === 'rollAll'" :name="open.has(row.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="size-4 shrink-0 text-muted" />
        </component>
        <ul v-if="row.kind === 'rollAll' && open.has(row.id)" class="px-3 pb-2 ps-9 space-y-1">
          <li v-for="(item, i) in row.items" :key="i" class="flex gap-2">
            <span class="truncate">{{ item.elementName }}</span>
            <span class="ms-auto font-semibold tabular-nums">{{ itemSummary(item) }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
