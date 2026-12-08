/**
 * Para los botones + y −: un paso al pulsar y, mientras se mantienen pulsados, pasos repetidos
 * que aumentan al cabo de un tiempo (multiplicador 10 después de unos 2,5 segundos).
 */
export function useHoldRepeat(action: (multiplier: number) => void) {
  let delay: ReturnType<typeof setTimeout> | undefined
  let repeat: ReturnType<typeof setInterval> | undefined
  let count = 0

  function stop() {
    clearTimeout(delay)
    clearInterval(repeat)
  }

  function start() {
    stop()
    count = 0
    action(1)
    delay = setTimeout(() => {
      repeat = setInterval(() => {
        count++
        action(count > 20 ? 10 : 1)
      }, 120)
    }, 450)
  }

  onBeforeUnmount(stop)
  return { start, stop }
}
