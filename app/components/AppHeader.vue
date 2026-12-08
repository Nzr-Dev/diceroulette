<script setup lang="ts">
/** Parte superior de todas las páginas: logotipo, biblioteca, cuenta, ayuda, idioma y tema. En móviles, solo iconos. */
const { t, locale, locales, setLocale } = useI18n()
const localePath = useLocalePath()
const colorMode = useColorMode()
const { user, signInOpen, deleteOpen, signOut } = useAccount()
const { syncNow } = useSync()

/** Ordenados alfabéticamente según el nombre de cada idioma en ese mismo idioma. */
const sorted = computed(() =>
  locales.value
    .map((l) => ({ code: l.code as string, name: l.name ?? l.code }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
)
const current = computed(() => sorted.value.find((l) => l.code === locale.value))
const languageItems = computed(() =>
  sorted.value.map((l) => ({
    label: l.name,
    code: l.code,
    slot: 'language' as const,
    type: 'checkbox' as const,
    checked: l.code === locale.value,
    onSelect: () => void setLocale(l.code as typeof locale.value),
  })),
)

const accountItems = computed(() => [
  [{ label: user.value?.name ?? '', description: user.value?.email, type: 'label' as const }],
  [
    { label: t('account.syncNow'), icon: 'i-lucide-refresh-cw', onSelect: (): void => void syncNow() },
    { label: t('account.signOut'), icon: 'i-lucide-log-out', onSelect: (): void => void signOut() },
  ],
  [{ label: t('account.deleteAccount'), icon: 'i-lucide-user-x', color: 'error' as const, onSelect: (): void => { deleteOpen.value = true } }],
])

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (value: boolean) => {
    colorMode.preference = value ? 'dark' : 'light'
  },
})
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default/90 backdrop-blur">
    <div class="max-w-3xl mx-auto px-2 sm:px-4 h-14 flex items-center gap-1 sm:gap-2">
      <NuxtLink :to="localePath('/')" class="flex items-center gap-2 font-semibold tracking-tight me-auto" :aria-label="'DiceRoulette'">
        <UIcon name="i-lucide-dices" class="size-6" />
        <span class="max-[400px]:hidden">DiceRoulette</span>
      </NuxtLink>

      <UButton :to="localePath('/library')" icon="i-lucide-library" color="neutral" variant="ghost" :aria-label="t('nav.library')">
        <span class="hidden sm:inline">{{ t('nav.library') }}</span>
      </UButton>

      <ClientOnly>
        <UDropdownMenu v-if="user" :items="accountItems">
          <UButton color="neutral" variant="ghost" :aria-label="t('account.menu')" class="px-1.5">
            <UAvatar :src="user.image ?? undefined" :alt="user.name" size="xs" />
            <span class="hidden sm:inline max-w-24 truncate">{{ user.name }}</span>
          </UButton>
        </UDropdownMenu>
        <UButton v-else icon="i-lucide-user-round" color="neutral" variant="ghost" :aria-label="t('account.signIn')" @click="signInOpen = true">
          <span class="hidden sm:inline">{{ t('account.signIn') }}</span>
        </UButton>
        <template #fallback><div class="size-9" /></template>
      </ClientOnly>

      <UButton :to="localePath('/help')" icon="i-lucide-circle-help" color="neutral" variant="ghost" :aria-label="t('nav.help')">
        <span class="hidden sm:inline">{{ t('nav.help') }}</span>
      </UButton>

      <UDropdownMenu :items="languageItems" :content="{ align: 'end' }" :ui="{ content: 'max-h-80' }">
        <UButton color="neutral" variant="ghost" :aria-label="`${t('header.language')}: ${current?.name ?? ''}`">
          <LangFlag :code="locale" />
          <span class="hidden sm:inline">{{ current?.name }}</span>
        </UButton>
        <template #language-leading="{ item }">
          <LangFlag :code="(item as { code: string }).code" />
        </template>
      </UDropdownMenu>

      <ClientOnly>
        <USwitch
          v-model="isDark"
          :aria-label="t('header.theme')"
          checked-icon="i-lucide-moon"
          unchecked-icon="i-lucide-sun"
          class="ms-1"
        />
        <template #fallback>
          <div class="w-11 h-5" />
        </template>
      </ClientOnly>
    </div>
    <AccountModals />
    <SettingsModal />
  </header>
</template>
