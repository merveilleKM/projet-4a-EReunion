import { mockMeetings } from './mock/meetings'
import type { Meeting } from './types'

/**
 * Accès aux réunions. Version fictive : les données vivent en mémoire
 * (une suppression dure jusqu'au rechargement de la page).
 * Avec le backend : GET /api/meetings, DELETE /api/meetings/:id.
 */
let store = [...mockMeetings]
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function listMeetings(): Promise<Meeting[]> {
  await delay(400)
  // Plus récente en premier ; la réunion en cours toujours en tête
  return [...store].sort((a, b) =>
    a.status === 'recording' ? -1 : b.status === 'recording' ? 1 : b.startsAt.localeCompare(a.startsAt),
  )
}

export async function deleteMeeting(id: string): Promise<void> {
  await delay(300)
  store = store.filter((m) => m.id !== id)
}
