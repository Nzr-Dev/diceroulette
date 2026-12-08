/**
 * Mantiene la pantalla encendida mientras se juega (para que el teléfono no se apague sobre la mesa).
 * La opción se recuerda en este dispositivo. Los navegadores que no lo admiten simplemente ocultan el interruptor.
 */
const KEY = 'diceroulette:keepAwake'

export function useWakeLock() {
  const supported = ref(false)
  const active = ref(false)
  let sentinel: WakeLockSentinel | null = null

  function remembered(): boolean {
    try {
      return localStorage.getItem(KEY) === '1'
    } catch {
      return false
    }
  }
  function remember(value: boolean) {
    try {
      localStorage.setItem(KEY, value ? '1' : '0')
    } catch {
      /* modo privado: simplemente no se recordará */
    }
  }

  async function acquire() {
    try {
      sentinel = await navigator.wakeLock.request('screen')
      sentinel.addEventListener('release', () => (sentinel = null))
      active.value = true
    } catch {
      active.value = false // low battery, or not allowed right now
    }
  }
  async function release() {
    try {
      await sentinel?.release()
    } finally {
      sentinel = null
      active.value = false
    }
  }

  async function toggle() {
    if (active.value) {
      remember(false)
      await release()
    } else {
      remember(true)
      await acquire()
    }
  }

  // El sistema libera el bloqueo al ocultar la pestaña; vuelve a activarlo cuando se muestra de nuevo.
  function onVisible() {
    if (document.visibilityState === 'visible' && remembered() && !sentinel) void acquire()
  }

  onMounted(() => {
    supported.value = 'wakeLock' in navigator
    if (!supported.value) return
    document.addEventListener('visibilitychange', onVisible)
    if (remembered()) void acquire()
  })
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisible)
    void release()
  })

  return { supported, active, toggle }
}
