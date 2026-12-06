import { mockMeetings } from './mock/meetings'
import type { Meeting, NewMeetingInput } from './types'

/**
 * Accès aux réunions. Version fictive : les données vivent en mémoire
 * (les changements durent jusqu'au rechargement de la page).
 * Avec le backend : GET /api/meetings, POST /api/meetings, DELETE /api/meetings/:id.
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
    documentNames: input.documentNames,
    capture: input.capture,
  }
  store = [meeting, ...store]
  return meeting
}

export async function deleteMeeting(id: string): Promise<void> {
  await delay(300)
  store = store.filter((m) => m.id !== id)
}
