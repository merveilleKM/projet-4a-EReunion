import { daysLate } from './actions'
import { listGlossary } from './glossary'
import { listMeetings } from './meetings'
import { getReview, hasOwnContent } from './review'
import { readSettings } from './settings'
import type { AppNotification, User } from './types'

/**
 * Notifications de la cloche (barre du haut). Elles ne sont pas stockées : elles se déduisent
 * de l'état des réunions, des actions et du glossaire, donc disparaissent une fois traitées.
 * Les types affichés se choisissent dans l'écran 15. Avec le backend : GET /api/notifications.
 */
export async function listNotifications(user: User): Promise<AppNotification[]> {
  const enabled = readSettings(user.id).notifications
  const meetings = await listMeetings()
  const list: AppNotification[] = []

  for (const m of meetings) {
    if (enabled.failed && m.status === 'failed')
      list.push({ id: `failed-${m.id}`, kind: 'failed', subject: m.title, href: `/meetings/${m.id}/finalizing` })
    if (enabled.toReview && m.status === 'to_review')
      list.push({
        id: `toReview-${m.id}`,
        kind: 'toReview',
        subject: m.title,
        count: m.blocksToReview ?? 0,
        href: `/meetings/${m.id}`,
      })
  }

  if (enabled.overdueActions) {
    // Pas les réunions en finalisation : leur compte rendu n'est peut-être pas encore complet
    const ready = meetings.filter((m) => (m.status === 'to_review' || m.status === 'validated') && hasOwnContent(m.id))
    const reviews = await Promise.all(ready.map((m) => getReview(m.id)))
    for (const action of reviews.flatMap((r) => r.actions)) {
      const late = daysLate(action.due)
      if (action.status !== 'done' && late > 0)
        list.push({
          id: `overdue-${action.id}-${action.due}`,
          kind: 'overdueActions',
          subject: action.text,
          count: late,
          href: '/actions?status=overdue',
        })
    }
  }

  // Le glossaire n'est modifiable que par l'admin
  const glossary = await listGlossary()
  const terms = glossary.filter((g) => g.status === 'to_confirm')
  if (enabled.glossary && user.role === 'admin' && terms.length > 0)
    list.push({
      id: `glossary-${terms.map((g) => g.term).join('-')}`,
      kind: 'glossary',
      subject: terms.map((g) => g.term).join(', '),
      count: terms.length,
      href: '/admin/glossary?status=to_confirm',
    })

  return list
}

const seenKey = (userId: string) => `ereunion.notifications.${userId}`

/** Notifications déjà vues, pour n'afficher la pastille que s'il y a du nouveau. */
export function readSeen(userId: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(seenKey(userId)) ?? '[]') as string[]
  } catch {
    return []
  }
}

export const saveSeen = (userId: string, ids: string[]) => localStorage.setItem(seenKey(userId), JSON.stringify(ids))
