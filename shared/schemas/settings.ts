import { z } from 'zod'
import { LIMITS } from './limits'
import { colorSchema } from './common'

export const LOCALES = ['es', 'ca', 'en', 'pt-BR', 'pt-PT', 'fr', 'de', 'it', 'pl', 'ru', 'uk', 'el', 'tr', 'sv', 'da', 'nb', 'fi', 'is', 'ko',
  'eu', 'gl', 'ro', 'bg', 'sr', 'hr', 'bs', 'sl', 'mk', 'sq', 'et', 'lv', 'lt', 'ka', 'hy',
  'ja', 'zh-CN', 'zh-TW', 'id', 'ms', 'vi', 'th', 'km', 'lo', 'mn',
  'kk', 'uz', 'ky', 'tk', 'hi', 'bn', 'am',
  'ar', 'fa'] as const
export const THEMES = ['dark', 'light'] as const

/** Glow colors of the dice. The winner ring follows the text color of the die unless a color is chosen. */
export const DEFAULT_HIGHLIGHT_COLORS = { critical: '#22c55e', fumble: '#ef4444', winner: null } as const
export const highlightColorsSchema = z.object({
  critical: colorSchema.default(DEFAULT_HIGHLIGHT_COLORS.critical),
  fumble: colorSchema.default(DEFAULT_HIGHLIGHT_COLORS.fumble),
  /** Null = automatic (the text color of each die). */
  winner: colorSchema.nullable().default(DEFAULT_HIGHLIGHT_COLORS.winner),
})

/** Preferences of this device. Dark is the default theme. */
export const settingsSchema = z.object({
  theme: z.enum(THEMES).default('dark'),
  /** Null = not chosen yet, use the browser language. */
  locale: z.enum(LOCALES).nullable().default(null),
  highlightColors: highlightColorsSchema.prefault({}),
  historyLimit: z.int().min(1).max(1000).default(LIMITS.defaultHistoryEntries),
})

export type Settings = z.infer<typeof settingsSchema>
export type Locale = (typeof LOCALES)[number]
