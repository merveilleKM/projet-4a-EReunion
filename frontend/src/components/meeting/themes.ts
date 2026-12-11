import type { ThemeKey } from '@/api/types'
import type { PaletteColor } from './colors'

/** Couleur de chaque thème (Figma : Budget teal, Marketing orange, Logistics sky, Planning blue, Staffing green, Risks pink). */
export const THEME_COLORS: Record<ThemeKey, PaletteColor> = {
  budget: 'teal',
  marketing: 'orange',
  logistics: 'sky',
  planning: 'blue',
  staffing: 'green',
  risks: 'pink',
}

export const THEME_KEYS = Object.keys(THEME_COLORS) as ThemeKey[]
