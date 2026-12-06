import type { AudioSource, MeetingSource } from '@/api/types'

/** Fichier choisi par l'utilisateur (on ne garde que ce qui est affiché). */
export interface PickedFile {
  name: string
  size: number
}

/** Toutes les données saisies dans les 4 étapes de la modale « Nouvelle réunion ». */
export interface NewMeetingForm {
  // Étape 1 · Détails
  title: string
  date: string // AAAA-MM-JJ (champ <input type="date">)
  time: string // HH:MM
  agendaText: string // un point de l'ordre du jour par ligne
  // Étape 2 · Participants
  participantIds: string[]
  // Étape 3 · Documents de référence
  documents: PickedFile[]
  // Étape 4 · Capture
  source: MeetingSource
  audioSource: AudioSource
  spokenLanguage: string
  minutesLanguage: string
  aiDraft: boolean
  importFile: PickedFile | null
}

export type FormErrors = Partial<Record<'title' | 'date' | 'time' | 'participants' | 'importFile', string>>

/** Propriétés communes à chaque étape. */
export interface StepProps {
  form: NewMeetingForm
  update: (patch: Partial<NewMeetingForm>) => void
  errors: FormErrors
}

/** Valeurs de départ : aujourd'hui, à l'heure pleine suivante. */
export function initialForm(source: MeetingSource): NewMeetingForm {
  const next = new Date()
  next.setHours(next.getHours() + 1, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    title: '',
    date: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    time: `${pad(next.getHours())}:00`,
    agendaText: '',
    participantIds: [],
    documents: [],
    source,
    audioSource: 'room',
    spokenLanguage: 'fr',
    minutesLanguage: 'fr',
    aiDraft: true,
    importFile: null,
  }
}

/** Points de l'ordre du jour : lignes non vides du champ texte. */
export const agendaItems = (form: NewMeetingForm) =>
  form.agendaText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

/** Langues proposées pour la transcription et le compte rendu. */
export const LANGUAGE_CODES = ['fr', 'en', 'es', 'de'] as const

/** Formats acceptés à l'import (UC1) et taille maximale : 2 Go. */
export const IMPORT_ACCEPT = '.mp4,.mov,.webm,.mp3,.wav,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav'
export const IMPORT_MAX_BYTES = 2 * 1024 ** 3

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
