/**
 * Palette des intervenants et des thèmes (Style guide › Intervenants et thèmes).
 * Tailwind ne génère que les classes écrites en entier dans le code :
 * on liste donc explicitement chaque classe au lieu de construire `bg-speaker-${color}`.
 */
export type PaletteColor = 'blue' | 'teal' | 'orange' | 'violet' | 'pink' | 'green' | 'sky' | 'slate'

/** Fond plein (pastille d'intervenant). */
export const solidBg: Record<PaletteColor, string> = {
  blue: 'bg-speaker-blue',
  teal: 'bg-speaker-teal',
  orange: 'bg-speaker-orange',
  violet: 'bg-speaker-violet',
  pink: 'bg-speaker-pink',
  green: 'bg-speaker-green',
  sky: 'bg-speaker-sky',
  slate: 'bg-speaker-slate',
}

/** Fond à 13 % + texte de la même couleur (étiquette de thème). */
export const tintClasses: Record<PaletteColor, string> = {
  blue: 'bg-speaker-blue/13 text-speaker-blue',
  teal: 'bg-speaker-teal/13 text-speaker-teal',
  orange: 'bg-speaker-orange/13 text-speaker-orange',
  violet: 'bg-speaker-violet/13 text-speaker-violet',
  pink: 'bg-speaker-pink/13 text-speaker-pink',
  green: 'bg-speaker-green/13 text-speaker-green',
  sky: 'bg-speaker-sky/13 text-speaker-sky',
  slate: 'bg-speaker-slate/13 text-speaker-slate',
}

/** Variable CSS de la couleur, pour les styles calculés (graphiques, couleurs mélangées). */
export const paletteVar = (color: PaletteColor) => `var(--color-speaker-${color})`
