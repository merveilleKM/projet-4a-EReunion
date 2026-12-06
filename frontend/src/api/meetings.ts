import { mockMeetings } from './mock/meetings'
import type { CaptureSettings, Meeting, NewMeetingInput } from './types'

/**
 * Accès aux réunions. Version fictive : les données vivent en mémoire
 * (les changements durent jusqu'au rechargement de la page).
 * Avec le backend : GET /api/meetings, GET/PATCH/DELETE /api/meetings/:id,
 * POST /api/meetings, POST /api/meetings/:id/recording.
 */
let store = [...mockMeetings]
let nextId = store.length + 1
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function listMeetings(): Promise<Meeting[]> {
  await delay(400)
  // Plus récente en premier ; la réunion en cours toujours en tête
  return [...store].sort((a, b) =>
    a.status === 'recording' ? -1 : b.status === 'recording' ? 1 : b.startsAt.localeCompare(a.startsAt),
  )
}

/** Une réunion par son identifiant ; null si elle n'existe pas (ou plus). */
export async function getMeeting(id: string): Promise<Meeting | null> {
  await delay(300)
  return store.find((m) => m.id === id) ?? null
}

/** Remplace la réunion `id` par sa version modifiée et la renvoie. */
function save(id: string, patch: Partial<Meeting>): Meeting {
  const current = store.find((m) => m.id === id)
  if (!current) throw new Error(`Réunion ${id} introuvable`)
  const updated = { ...current, ...patch }
  store = store.map((m) => (m.id === id ? updated : m))
  return updated
}

/** Modifie une réunion planifiée (titre, date, ordre du jour, participants…). */
export async function updateMeeting({ id, patch }: { id: string; patch: Partial<Meeting> }): Promise<Meeting> {
  await delay(400)
  if (patch.agenda) patch = { ...patch, agendaCount: patch.agenda.length }
  return save(id, patch)
}

/**
 * Lance l'enregistrement (écran 04 -> 05) : la réunion passe « en cours »
 * avec les réglages de capture choisis. Le chronomètre part de maintenant.
 */
export async function startRecording({
  id,
  capture,
  startedBy,
}: {
  id: string
  capture: CaptureSettings
  startedBy: string
}): Promise<Meeting> {
  await delay(400)
  return save(id, {
    status: 'recording',
    startsAt: new Date().toISOString(),
    blocksDrafted: 0,
    capture,
    startedBy,
  })
}

/**
 * Crée une réunion (UC1).
 * - import d'un fichier : statut « finalizing », le traitement IA démarre (UC10)
 * - capture en direct ou « enregistrer comme planifiée » : statut « scheduled »
 */
export async function createMeeting(input: NewMeetingInput): Promise<Meeting> {
  await delay(500)
  const isImport = input.source === 'import' && !input.scheduleOnly
  const meeting: Meeting = {
    id: `m${nextId++}`,
    title: input.title,
    agendaCount: input.agenda.length,
    agenda: input.agenda,
    startsAt: input.startsAt,
    durationSec: null,
    participants: input.participants,
    source: input.source,
    status: isImport ? 'finalizing' : 'scheduled',
    progress: isImport ? 0 : undefined,
    documents: input.documents,
    capture: input.capture,
  }
  store = [meeting, ...store]
  return meeting
}

export async function deleteMeeting(id: string): Promise<void> {
  await delay(300)
  store = store.filter((m) => m.id !== id)
}
