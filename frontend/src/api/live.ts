import { scriptSpeakers, steeringCommitteeSession } from './mock/live'
import type { LiveSession } from './types'

/**
 * Capture en direct (écran 05). Version fictive : la session vit en mémoire.
 * Avec le backend : GET /api/meetings/:id/live puis un flux WebSocket
 * qui pousse les nouvelles phrases et les blocs rédigés par l'IA.
 */
const sessions = new Map<string, LiveSession>([['m1', steeringCommitteeSession()]])
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function getLiveSession(meetingId: string): Promise<LiveSession> {
  await delay(300)
  // Réunion qui vient d'être lancée : transcription vide, le scénario démarre au début
  return sessions.get(meetingId) ?? { speakers: scriptSpeakers(), lines: [], blocks: [], alerts: [], scriptCursor: 0 }
}

/** Garde l'état de la session (pour la reprendre ou la relire après l'arrêt). */
export async function saveLiveSession({ meetingId, session }: { meetingId: string; session: LiveSession }) {
  await delay(100)
  sessions.set(meetingId, session)
}

/** Lecture directe (sans délai) pour construire la relecture après l'arrêt. */
export function peekLiveSession(meetingId: string) {
  return sessions.get(meetingId)
}
