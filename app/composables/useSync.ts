import type { SyncResponse } from '#shared/sync'
import { runSync, type SyncResult } from '~/sync/client'
import { authClient } from '~/utils/authClient'

/** Compartido por toda la aplicación: una sincronización a la vez y un único estado. */
const state = reactive({
  status: 'idle' as 'idle' | 'syncing' | 'error' | 'offline' | 'other-account',
  lastSyncedAt: null as string | null,
  conflictCopies: 0,
  rejected: 0,
})
let running = false
let started = false

export function useSync() {
  const { t } = useI18n()
  const session = authClient.useSession()
  const library = useLibraryStore()
  const table = useTableStore()

  async function syncNow(options: { adoptLocal?: boolean } = {}): Promise<void> {
    const user = session.value.data?.user
    if (!user || running) return
    if (!navigator.onLine) {
      state.status = 'offline'
      return
    }
    running = true
    state.status = 'syncing'
    try {
      await table.flush() // save what is being edited first, so it goes in this sync
      const result: SyncResult = await runSync(
        getDb(),
        (request) => $fetch<SyncResponse>('/api/sync', { method: 'POST', body: request }),
        user.id,
        { conflictName: (name) => t('account.conflictName', { name }), adoptLocal: options.adoptLocal },
      )
      if (result.status === 'other-account') {
        state.status = 'other-account'
        return
      }
      state.status = 'idle'
      state.lastSyncedAt = new Date().toISOString()
      state.conflictCopies = result.conflictCopies
      state.rejected = result.rejected.length
      if (result.pulled > 0 || result.conflictCopies > 0) await library.load()
    } catch {
      state.status = navigator.onLine ? 'error' : 'offline'
    } finally {
      running = false
    }
  }

  /** Inicia la sincronización automática (se llama una vez desde el diseño): al iniciar sesión, al volver y periódicamente. */
  function start() {
    if (started) return
    started = true
    watch(
      () => session.value.data?.user?.id,
      (id) => {
        if (id) void syncNow()
      },
      { immediate: true },
    )
    const soon = () => void syncNow()
    window.addEventListener('online', soon)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') soon()
    })
    let ticks = 0
    setInterval(async () => {
      if (document.visibilityState !== 'visible' || !session.value.data?.user) return
      ticks++
      const dirty = (await getDb().tableMeta.filter((m) => m.dirty).count()) > 0
      // Sube los cambios en 30 segundos; busca cambios de otros dispositivos cada 5 minutos.
      if (dirty || ticks % 10 === 0) void syncNow()
    }, 30_000)
  }

  return { state, session, syncNow, start }
}
