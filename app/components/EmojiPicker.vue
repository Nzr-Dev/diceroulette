<script setup lang="ts">
import { loadEmojiGroups, readRecentEmojis, rememberEmoji } from '~/composables/useEmojiData'

/** Selector de emojis accesible en una ventana: búsqueda, categorías y recientes. Usa emojis del sistema, sin solicitudes externas. */
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ select: [emoji: string] }>()
const { t, locale } = useI18n()

const GROUP_ICONS = ['i-lucide-smile', 'i-lucide-users', 'i-lucide-paw-print', 'i-lucide-utensils', 'i-lucide-car', 'i-lucide-trophy', 'i-lucide-lightbulb', 'i-lucide-hash', 'i-lucide-flag']
const MAX_RESULTS = 200

const groups = ref<[string, string][][]>([])
const loading = ref(true)
const query = ref('')
const tab = ref<number | 'recent'>(0)
const recents = ref<string[]>([])

watch(
  open,
  async (isOpen) => {
    if (!isOpen) return
    query.value = ''
    recents.value = readRecentEmojis()
    tab.value = recents.value.length ? 'recent' : 0
    loading.value = groups.value.length === 0
    groups.value = await loadEmojiGroups(locale.value)
    loading.value = false
  },
  { immediate: true },
)

const shown = computed<string[]>(() => {
  const q = query.value.trim().toLowerCase()
  if (q) {
    const found: string[] = []
    for (const group of groups.value) {
      for (const [emoji, text] of group) {
        if (text.includes(q)) found.push(emoji)
        if (found.length >= MAX_RESULTS) return found
      }
    }
    return found
  }
  if (tab.value === 'recent') return recents.value
  return (groups.value[tab.value] ?? []).map(([emoji]) => emoji)
})

function pick(emoji: string) {
  rememberEmoji(emoji)
  emit('select', emoji)
  open.value = false
}

const tabs = computed(() => [
  ...(recents.value.length ? [{ key: 'recent' as const, icon: 'i-lucide-history', label: t('emoji.recent') }] : []),
  ...GROUP_ICONS.map((icon, i) => ({ key: i, icon, label: t(`emoji.group${i}`) })),
])
</script>

<template>
  <UModal v-model:open="open" :title="t('emoji.title')" :description="t('emoji.description')" :ui="{ content: 'max-w-md' }">
    <template #body>
      <div class="space-y-3">
        <UInput v-model="query" type="search" icon="i-lucide-search" autofocus class="w-full" :placeholder="t('emoji.search')" :aria-label="t('emoji.search')" />

        <div v-if="!query" class="flex flex-wrap gap-1" role="group" :aria-label="t('emoji.categories')">
          <UButton
            v-for="item in tabs"
            :key="item.key"
            :icon="item.icon"
            size="sm"
            color="neutral"
            :variant="tab === item.key ? 'solid' : 'ghost'"
            :aria-label="item.label"
            :aria-pressed="tab === item.key"
            :title="item.label"
            @click="tab = item.key"
          />
        </div>

        <div class="h-64 overflow-y-auto" aria-live="polite">
          <p v-if="loading" class="py-8 text-center text-sm text-muted">{{ t('emoji.loading') }}</p>
          <p v-else-if="shown.length === 0" class="py-8 text-center text-sm text-muted">{{ t('emoji.none') }}</p>
          <ul v-else class="grid grid-cols-8 gap-1">
            <li v-for="emoji in shown" :key="emoji">
              <button
                type="button"
                class="size-9 w-full rounded-md text-2xl leading-none hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                :aria-label="emoji"
                @click="pick(emoji)"
              >{{ emoji }}</button>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </UModal>
</template>
