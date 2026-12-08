import { authClient } from '~/utils/authClient'

/** Inicia y cierra sesión y elimina la cuenta; lo comparten el encabezado, los diálogos y el panel de la biblioteca. */
export function useAccount() {
  const { t } = useI18n()
  const toast = useToast()
  const { session } = useSync()
  const signInOpen = useState('account-signin-open', () => false)
  const deleteOpen = useState('account-delete-open', () => false)
  const busy = useState('account-busy', () => false)
  const user = computed(() => session.value.data?.user ?? null)

  async function signIn() {
    busy.value = true
    // Google redirige a la persona y la devuelve a esta misma página.
    await authClient.signIn.social({ provider: 'google', callbackURL: window.location.href })
    busy.value = false
  }

  async function signOut() {
    busy.value = true
    await authClient.signOut()
    busy.value = false
  }

  async function deleteAccount() {
    busy.value = true
    const { error } = await authClient.deleteUser()
    busy.value = false
    deleteOpen.value = false
    if (error) {
      toast.add({ title: t('account.deleteFailed'), color: 'error', icon: 'i-lucide-circle-alert' })
      return
    }
    // Las tablas permanecen en este dispositivo, pero dejan de estar vinculadas a una cuenta.
    const db = getDb()
    await db.transaction('rw', db.tableMeta, db.syncState, async () => {
      await db.syncState.clear()
      await db.tableMeta.toCollection().modify({ serverRevision: null, dirty: false })
    })
    toast.add({ title: t('account.deleted'), color: 'success', icon: 'i-lucide-circle-check' })
  }

  return { session, user, busy, signInOpen, deleteOpen, signIn, signOut, deleteAccount }
}
