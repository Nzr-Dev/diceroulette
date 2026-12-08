// Un reloj compartido por todos los temporizadores en pantalla (en vez de un intervalo por tarjeta).
const now = ref(Date.now())
let users = 0
let handle: ReturnType<typeof setInterval> | undefined

/** Hora actual en ms, actualizada 4 veces por segundo mientras la use al menos un componente. */
export function useNow() {
  onMounted(() => {
    users++
    now.value = Date.now()
    handle ??= setInterval(() => (now.value = Date.now()), 250)
  })
  onBeforeUnmount(() => {
    users--
    if (users === 0 && handle) {
      clearInterval(handle)
      handle = undefined
    }
  })
  return now
}
