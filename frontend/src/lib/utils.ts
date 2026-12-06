import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Déclare nos tailles de texte (index.css) pour que twMerge ne les confonde pas
// avec des couleurs : sinon "text-body text-primary" perdrait l'une des deux.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { text: ['display', 'h1', 'h2', 'h3', 'body', 'small', 'caption'] },
  },
})

/**
 * Fusionne des classes Tailwind sans conflit :
 * cn('px-4', condition && 'px-2') garde seulement la dernière valeur de padding.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Initiales d'un nom complet : "Alice Dupont" -> "AD". */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}
