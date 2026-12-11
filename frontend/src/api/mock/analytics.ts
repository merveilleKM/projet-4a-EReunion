import type { Meeting, ThemeKey } from '../types'

/**
 * Chiffres d'une réunion pour le tableau de bord (écran 12), calculés sur ses blocs validés :
 * temps de parole par participant, temps par thème, mots les plus fréquents.
 */
export interface MeetingFigures {
  /** Secondes par id de participant. */
  talk: Record<string, number>
  themes: Partial<Record<ThemeKey, number>>
  /** Occurrences de chaque mot, avec le thème où il revient le plus. */
  words: Record<string, { count: number; theme: ThemeKey }>
}

/*
 * Les réunions de démonstration sans compte rendu propre n'ont pas de blocs à compter.
 * On leur donne des chiffres FICTIFS mais stables (tirés au sort à partir de leur id) et
 * cohérents avec leur titre : « Q3 budget arbitration » parle surtout de budget.
 * Avec le backend, tout viendra de GET /api/dashboard.
 */

const TITLE_THEMES: [RegExp, ThemeKey][] = [
  [/budget|finance|board/i, 'budget'],
  [/marketing|launch|campaign|client|customer|partnership/i, 'marketing'],
  [/supplier|logistic|infrastructure|platform/i, 'logistics'],
  [/recruit|\bhr\b|staff/i, 'staffing'],
  [/security|audit|legal|compliance|risk/i, 'risks'],
]

/** Mots typiques de chaque thème (la démo est en anglais, comme le Figma). */
const THEME_WORDS: Record<ThemeKey, string[]> = {
  budget: ['budget', 'forecast', 'CAPEX', 'margin', 'spending', 'invoice'],
  marketing: ['campaign', 'launch', 'TV spot', 'landing page', 'press kit', 'influencers'],
  logistics: ['supplier', 'delivery', 'shipment', 'stock', 'batch', 'provider'],
  planning: ['deadline', 'sprint', 'roadmap', 'milestone', 'January', 'priorities'],
  staffing: ['recruitment', 'hiring', 'onboarding', 'training', 'interviews', 'team'],
  risks: ['penalty', 'risk', 'compliance', 'audit', 'delay', 'security'],
}

/** Générateur pseudo-aléatoire à graine (mulberry32) : mêmes chiffres à chaque chargement. */
function seeded(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Répartit `total` secondes selon des poids (arrondi à 10 s). */
function split<K extends string>(total: number, weights: [K, number][]) {
  const sum = weights.reduce((s, [, w]) => s + w, 0)
  return Object.fromEntries(
    weights.filter(([, w]) => w > 0).map(([k, w]) => [k, Math.round((total * w) / sum / 10) * 10]),
  ) as Partial<Record<K, number>>
}

export function demoFigures(meeting: Meeting): MeetingFigures {
  const random = seeded(meeting.id)
  // Environ 90 % de la réunion est couverte par des blocs (le reste : accueil, silences)
  const covered = (meeting.durationSec ?? 0) * 0.9
  const main = TITLE_THEMES.find(([re]) => re.test(meeting.title))?.[1] ?? 'planning'

  const themeKeys = Object.keys(THEME_WORDS) as ThemeKey[]
  const themes = split(
    covered,
    themeKeys.map((k) => [k, k === main ? 3 + random() : random() < 0.5 ? random() * 1.2 : 0]),
  )
  const talk = split(
    covered,
    meeting.participants.map((p, i) => [p.id, (i === 0 ? 0.8 : 0.3) + random()] as [string, number]),
  ) as Record<string, number>

  const words: MeetingFigures['words'] = {}
  for (const [theme, sec] of Object.entries(themes) as [ThemeKey, number][]) {
    for (const word of THEME_WORDS[theme]) {
      const count = Math.round((sec / 60) * random() * 0.5)
      if (count > 0) words[word] = { count, theme }
    }
  }
  return { talk, themes, words }
}
