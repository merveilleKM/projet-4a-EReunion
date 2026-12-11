/**
 * Mise en forme des dates et durées selon la langue choisie
 * (Intl = API standard du navigateur, aucune dépendance).
 */

/** "12 Nov 2026" (en) / "12 nov. 2026" (fr) */
export function formatDate(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

/** "12 Nov" (en) / "12 nov." (fr) — date courte, sans l'année. */
export function formatShortDate(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short' }).format(new Date(iso))
}

/** "10:00" */
export function formatTime(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** "12 Nov, 11:20" — date et heure d'un commentaire. */
export function formatDateTime(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** Chronomètre "00:42:17" (réunion en cours). */
export function formatClock(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

/** Lit "00:41:40" ou "41:40" en secondes ; null si la saisie n'est pas une heure valide. */
export function parseClock(value: string): number | null {
  const parts = value.trim().split(':')
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d{1,2}$/.test(p))) return null
  const [h, m, s] = (parts.length === 2 ? [0, ...parts.map(Number)] : parts.map(Number)) as [number, number, number]
  if (m > 59 || s > 59) return null
  return h * 3600 + m * 60 + s
}

/** Durée terminée, comme dans le Figma : "45 min" sous une heure, sinon "1h30". */
export function formatDuration(totalSec: number) {
  const minutes = Math.round(totalSec / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`
}

/** "12,4 Mo" — taille lisible d'un fichier. */
export function formatSize(bytes: number, lang: string) {
  const units = lang === 'en' ? ['B', 'KB', 'MB', 'GB'] : ['o', 'Ko', 'Mo', 'Go']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString(lang, { maximumFractionDigits: 1 })} ${units[unit]}`
}

/** Vrai si la date est dans les `days` derniers jours (ex. dernière activité récente). */
export function isWithinDays(iso: string, days: number) {
  return Date.now() - new Date(iso).getTime() < days * 86_400_000
}
