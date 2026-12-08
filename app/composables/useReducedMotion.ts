/** Indica si la persona pidió al sistema reducir las animaciones. Solo en el cliente. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
