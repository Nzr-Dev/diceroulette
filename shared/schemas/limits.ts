/**
 * Límites compartidos por la aplicación y el servidor.
 * Todo lo que valida una tabla (importación, guardado, sincronización) los lee de aquí,
 * así que cambiar un número solo requiere modificar una línea.
 */
export const LIMITS = {
  /** Nube: tamaño máximo de una tabla (JSON serializado, en bytes). */
  maxTableBytes: 1_000_000,
  /** Nube: tamaño total máximo por cuenta (en bytes). */
  maxAccountBytes: 25_000_000,

  /** Número máximo de elementos en una tabla. */
  maxElementsPerTable: 500,
  /** Número máximo de grupos de dados (por ejemplo, 1d20 + 2d6 = 2 grupos) en un elemento de dados. */
  maxGroupsPerElement: 20,
  /** Número máximo de dados en un grupo. */
  maxDicePerGroup: 1000,
  /** Número máximo de caras de un dado. */
  maxFacesPerDie: 1000,
  /** Número máximo de sectores de una ruleta. */
  maxSectorsPerWheel: 500,
  /** Número máximo de modificadores fijos en un elemento de dados. */
  maxModifiersPerElement: 50,
  /** Número máximo de contadores dentro de un elemento contador (comparten todas las reglas). */
  maxCountersPerElement: 12,
  /** Número máximo de alertas en un contador. */
  maxAlertsPerCounter: 50,

  /** Longitud máxima de nombres y etiquetas. */
  maxNameLength: 100,
  /** Longitud máxima del nombre de un icono. */
  maxIconLength: 64,
  /** Longitud máxima de un emoji (algunos usan varios puntos de código). */
  maxEmojiLength: 16,

  /** Duración máxima de un temporizador, en segundos (24 horas). */
  maxTimerSeconds: 86_400,

  /** Historial local: entradas que se conservan por tabla de forma predeterminada. */
  defaultHistoryEntries: 100,
} as const

/** Número máximo de opciones ya extraídas que puede contener una lista de exclusión. */
export const MAX_EXCLUDED_IDS = LIMITS.maxFacesPerDie * LIMITS.maxGroupsPerElement

/** Tamaño en bytes de un valor una vez serializado como JSON (UTF-8). */
export function jsonSizeBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length
}
