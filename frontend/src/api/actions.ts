import { isDecision } from '@/lib/decisions'
import { getReview } from './review'
import { listSearchableMeetings } from './search'
import type { ActionItem, ActionStatus, Meeting, MinuteBlock, Speaker } from './types'

/**
 * Actions & décisions de toutes les réunions (UC6, écran 11). Version fictive :
 * chaque action est rangée dans la relecture de sa réunion (onglet « Actions » de l'écran 07),
 * cette vue les rassemble. Avec le backend : GET /api/actions, GET /api/decisions.
 */
export const ACTION_STATUSES: ActionStatus[] = ['todo', 'in_progress', 'done']

export type MeetingRef = Pick<Meeting, 'id' | 'title' | 'startsAt'>

export interface ActionRow {
  action: ActionItem
  status: ActionStatus
  /** Échéance passée et action pas terminée. */
  overdue: boolean
  meeting: MeetingRef
  block?: MinuteBlock
  owner?: Speaker
}

export interface DecisionRow {
  meeting: MeetingRef
  block: MinuteBlock
}

export interface ActionsOverview {
  actions: ActionRow[]
  decisions: DecisionRow[]
  meetings: MeetingRef[]
}

const today = () => new Date().toISOString().slice(0, 10)

/** Jours de retard (0 si pas en retard). */
export function daysLate(due: string | undefined) {
  if (!due) return 0
  return Math.max(0, Math.round((Date.parse(today()) - Date.parse(due)) / 86_400_000))
}

export async function getActionsOverview(): Promise<ActionsOverview> {
  const meetings = await listSearchableMeetings()
  const reviews = await Promise.all(meetings.map((m) => getReview(m.id)))
  const refs: MeetingRef[] = meetings.map((m) => ({ id: m.id, title: m.title, startsAt: m.startsAt }))

  const actions = refs.flatMap((meeting, i) =>
    reviews[i]!.actions.map((action): ActionRow => {
      const status = action.status ?? 'todo'
      return {
        action,
        status,
        overdue: status !== 'done' && daysLate(action.due) > 0,
        meeting,
        block: reviews[i]!.blocks.find((b) => b.id === action.blockId),
        owner: reviews[i]!.speakers.find((s) => s.id === action.ownerId),
      }
    }),
  )
  // Actions ouvertes d'abord, par échéance la plus proche ; terminées à la fin
  actions.sort(
    (a, b) =>
      Number(a.status === 'done') - Number(b.status === 'done') ||
      (a.status === 'done'
        ? (b.action.due ?? '').localeCompare(a.action.due ?? '')
        : (a.action.due ?? '9999').localeCompare(b.action.due ?? '9999')),
  )

  // Journal des décisions : blocs validés marqués « décision », les plus récents d'abord
  const decisions = refs
    .flatMap((meeting, i) =>
      reviews[i]!.blocks.filter((b) => b.status === 'validated' && isDecision(b)).map((block) => ({ meeting, block })),
    )
    .sort((a, b) => b.meeting.startsAt.localeCompare(a.meeting.startsAt) || b.block.startSec - a.block.startSec)

  return { actions, decisions, meetings: refs }
}
