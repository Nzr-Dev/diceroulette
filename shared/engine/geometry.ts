/**
 * Cálculos de dibujo para la ruleta y las caras de los dados. Recibe números simples y devuelve números o cadenas:
 * los componentes solo colocan el resultado en el SVG, así que ningún texto del usuario se convierte en código SVG.
 * Los ángulos están en grados; 0 = arriba y aumentan en sentido horario (el indicador de la ruleta está arriba).
 */

export interface SectorAngle {
  start: number
  end: number
  mid: number
}

/** Ángulo que ocupa cada sector, proporcional a su peso. Los ángulos suman exactamente 360°. */
export function sectorAngles(weights: readonly number[]): SectorAngle[] {
  const total = weights.reduce((sum, w) => sum + w, 0)
  let start = 0
  return weights.map((weight) => {
    const end = start + (total > 0 ? (weight / total) * 360 : 0)
    const sector = { start, end, mid: (start + end) / 2 }
    start = end
    return sector
  })
}

function polar(radius: number, degrees: number): [number, number] {
  const rad = ((degrees - 90) * Math.PI) / 180
  return [radius * Math.cos(rad), radius * Math.sin(rad)]
}

const round = (n: number) => Math.round(n * 1000) / 1000

/** Ruta SVG de una porción circular centrada en (0, 0). Un círculo completo (un sector) se dibuja en dos mitades. */
export function sectorPath(radius: number, startDeg: number, endDeg: number): string {
  if (endDeg - startDeg >= 359.999) {
    return `M0 ${-radius}A${radius} ${radius} 0 1 1 0 ${radius}A${radius} ${radius} 0 1 1 0 ${-radius}Z`
  }
  const [x1, y1] = polar(radius, startDeg)
  const [x2, y2] = polar(radius, endDeg)
  const large = endDeg - startDeg > 180 ? 1 : 0
  return `M0 0L${round(x1)} ${round(y1)}A${radius} ${radius} 0 ${large} 1 ${round(x2)} ${round(y2)}Z`
}

/**
 * Rotación (en grados, en sentido horario) que debe alcanzar la ruleta para que el indicador de arriba señale el sector
 * cuyo centro está en `midDeg`. Siempre gira hacia delante, al menos `extraTurns` vueltas completas.
 * `offsetDeg` desplaza el punto de detención dentro del sector para que la ruleta no se pare siempre en el centro.
 */
export function spinTarget(currentRotation: number, midDeg: number, extraTurns: number, offsetDeg = 0): number {
  const wanted = (((-(midDeg + offsetDeg)) % 360) + 360) % 360
  const base = currentRotation + extraTurns * 360
  const current = ((base % 360) + 360) % 360
  let delta = wanted - current
  if (delta < 0) delta += 360
  return base + delta
}

/** Rotación que muestra un sector de inmediato, sin girar. */
export function restRotation(midDeg: number): number {
  return (((-midDeg) % 360) + 360) % 360
}

/** Puntos de un polígono regular dentro de un cuadro de 0–100, con un vértice arriba. */
export function regularPolygonPoints(sides: number, radius = 46, center = 50): string {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * 2 * Math.PI - Math.PI / 2
    return `${round(center + radius * Math.cos(angle))},${round(center + radius * Math.sin(angle))}`
  }).join(' ')
}

/** Negro o blanco, según cuál se lea mejor sobre el fondo #RRGGBB indicado. */
export function readableTextColor(hex: string): '#000000' | '#ffffff' {
  const n = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const c = ((n >> shift) & 255) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
  return luminance > 0.4 ? '#000000' : '#ffffff'
}

/** 65 -> «01:05», 3725 -> «1:02: 05». El tiempo restante se redondea hacia arriba para que la pantalla no muestre 00:00 antes de tiempo. */
export function formatClock(ms: number, centiseconds = false, round: 'ceil' | 'floor' = 'ceil'): string {
  const two = (n: number) => String(n).padStart(2, '0')
  // Con centésimas: 2 dígitos después de los segundos. La cuenta atrás redondea hacia arriba para mostrar 00:00.00 solo cuando termina.
  const hundredths = Math.max(0, round === 'ceil' ? Math.ceil(ms / 10) : Math.floor(ms / 10))
  const total = centiseconds ? Math.floor(hundredths / 100) : Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const base = h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`
  return centiseconds ? `${base}.${two(hundredths % 100)}` : base
}
