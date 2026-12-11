import type { AudioSource, MeetingSource, Participant } from '@/api/types'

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
  // Étape 2 · Participants (liste réelle sélectionnée ou saisie)
  participants: Participant[]
  // Étape 3 · Documents de référence
  documents: PickedFile[]
  // Étape 4 · Capture
  source: MeetingSource
  audioSource: AudioSource
  spokenLanguage: string
  minutesLanguage: string
  aiDraft: boolean
  importFile: File | null
}

export type FormErrors = Partial<Record<'title' | 'date' | 'time' | 'participants' | 'importFile', string>>

/** Propriétés communes à chaque étape. */
export interface StepProps {
  form: NewMeetingForm
  update: (patch: Partial<NewMeetingForm>) => void
  errors: FormErrors
}

/** Valeurs de départ : aujourd'hui, à l'heure pleine suivante. `aiDraft` vient des paramètres (écran 15). */
export function initialForm(source: MeetingSource, aiDraft: boolean): NewMeetingForm {
  const next = new Date()
  next.setHours(next.getHours() + 1, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    title: '',
    date: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    time: `${pad(next.getHours())}:00`,
    agendaText: '',
    participants: [],
    documents: [],
    source,
    audioSource: 'room',
    spokenLanguage: 'en',
    minutesLanguage: 'en',
    aiDraft,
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
export const LANGUAGE_CODES = ['en', 'fr', 'es', 'de'] as const

/** Formats vidéo acceptés par le backend (routes/meetings.py) et taille maximale : 1 Go. */
export const IMPORT_ACCEPT = '.mp4,.webm,.mov,.mkv,.ogg,video/*'
export const IMPORT_MAX_BYTES = 1024 * 1024 * 1024
