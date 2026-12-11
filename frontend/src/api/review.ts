import { countAbbreviation } from '@/lib/abbreviations'
import {
  apiRequest,
  colorForKey,
  personKey,
  readJsonStorage,
  writeJsonStorage,
} from './client'
import {
  getMeeting,
  getMeetingMeta,
  type BackendBlock,
  type BackendMeetingDetail,
  type BackendParticipant,
  type BackendTheme,
} from './meetings'
import { listGlossary } from './glossary'
import type {
  ActionItem,
  BlockComment,
  BlockReference,
  FigureGap,
  GlossaryTerm,
  Meeting,
  MinuteBlock,
  Participant,
  ReviewData,
  Speaker,
  ThemeKey,
} from './types'

const EXTRAS_STORAGE_KEY = 'ereunion.reviewExtras'

interface BlockExtra {
  summary?: string
  decision?: boolean
  note?: boolean
}

interface MeetingReviewExtras {
  references: BlockReference[]
  comments: BlockComment[]
  figures: FigureGap[]
  actions: ActionItem[]
  blocks: Record<string, BlockExtra>
}

const EMPTY_EXTRAS: MeetingReviewExtras = {
  references: [],
  comments: [],
  figures: [],
  actions: [],
  blocks: {},
}

function readAllExtras(): Record<string, MeetingReviewExtras> {
  return readJsonStorage<Record<string, MeetingReviewExtras>>(EXTRAS_STORAGE_KEY, {})
}

function getExtras(meetingId: string): MeetingReviewExtras {
  return readAllExtras()[meetingId] ?? { ...EMPTY_EXTRAS, references: [], comments: [], figures: [], actions: [], blocks: {} }
}

function saveExtras(meetingId: string, next: MeetingReviewExtras): void {
  const all = readAllExtras()
  all[meetingId] = next
  writeJsonStorage(EXTRAS_STORAGE_KEY, all)
}

/** Toutes les réunions en base PostgreSQL possèdent leur propre compte rendu. */
export const hasOwnContent = (_meetingId: string) => true

const THEME_ALIASES: Record<string, ThemeKey> = {
  budget: 'budget',
  marketing: 'marketing',
  logistics: 'logistics',
  logistique: 'logistics',
  planning: 'planning',
  planification: 'planning',
  staffing: 'staffing',
  rh: 'staffing',
  ressources: 'staffing',
  risks: 'risks',
  risques: 'risks',
}

function themeNameToKey(name?: string | null): ThemeKey | undefined {
  if (!name) return undefined
  return THEME_ALIASES[name.trim().toLowerCase()]
}

async function ensureThemeId(key?: ThemeKey): Promise<number | null> {
  if (!key) return null
  const existing = await apiRequest<BackendTheme[]>('/themes')
  const match = existing.find((t) => themeNameToKey(t.name) === key)
  if (match) return match.id
  const created = await apiRequest<BackendTheme>('/themes', {
    method: 'POST',
    body: JSON.stringify({ name: key }),
  })
  return created.id
}

function resolveParticipantId(speakerId: string): number | null {
  if (!speakerId || speakerId === 'unassigned' || !/^\d+$/.test(speakerId)) return null
  return Number(speakerId)
}

function buildReviewData(
  detail: BackendMeetingDetail,
  backendBlocks: BackendBlock[],
  glossary: GlossaryTerm[],
): ReviewData {
  const meetingId = String(detail.id)
  const extras = getExtras(meetingId)
  const meta = getMeetingMeta(meetingId)

  const blocks: MinuteBlock[] = backendBlocks.map((b) => {
    const id = String(b.id)
    const extra = extras.blocks[id]
    const refCount = extras.references.filter((r) => r.blockId === id).length
    const comCount = extras.comments.filter((c) => c.blockId === id).length
    return {
      id,
      startSec: b.start_time,
      endSec: b.end_time,
      speakerId: b.participant ? String(b.participant.id) : 'unassigned',
      theme: themeNameToKey(b.theme?.name),
      summary: extra?.summary,
      text: b.text,
      comments: comCount,
      references: refCount,
      status: b.status,
      decision: extra?.decision,
      note: extra?.note,
    }
  })

  // Intervenants issus des participants réels de la réunion
  const speakers: (Speaker & { interventions: number })[] = detail.participants.map((p) => {
    const pid = String(p.id)
    const mine = blocks.filter((b) => b.speakerId === pid)
    const talkSec = mine.reduce((sum, b) => sum + Math.max(0, (b.endSec ?? b.startSec) - b.startSec), 0)
    return {
      id: pid,
      label: p.name,
      color: colorForKey(p.name),
      participantId: personKey(p.name),
      talkSec: Math.round(talkSec),
      interventions: mine.length,
    }
  })

  // Si des blocs n'ont pas encore d'intervenant attribué, on expose une voix « non attribuée »
  const unassignedBlocks = blocks.filter((b) => b.speakerId === 'unassigned')
  if (unassignedBlocks.length > 0) {
    const talkSec = unassignedBlocks.reduce(
      (sum, b) => sum + Math.max(0, (b.endSec ?? b.startSec) - b.startSec),
      0,
    )
    speakers.push({
      id: 'unassigned',
      label: 'Unassigned',
      color: 'slate',
      participantId: undefined,
      talkSec: Math.round(talkSec),
      interventions: unassignedBlocks.length,
    })
  }

  const maxBlockEnd = blocks.reduce((max, b) => Math.max(max, b.endSec ?? b.startSec), 0)
  const durationSec = Math.max(meta.durationSec ?? 0, Math.ceil(maxBlockEnd))

  const meetingGlossary = glossary.filter((g) =>
    blocks.some((b) => countAbbreviation(b.text, g.term) > 0),
  )

  return {
    durationSec,
    hasVideo: detail.has_video,
    videoFilename: detail.video_filename,
    speakers,
    lines: [],
    blocks,
    glossary: meetingGlossary,
    references: extras.references,
    comments: extras.comments,
    figures: extras.figures,
    actions: extras.actions,
  }
}

export async function getReview(meetingId: string): Promise<ReviewData> {
  const [detail, blocks, glossary] = await Promise.all([
    apiRequest<BackendMeetingDetail>(`/meetings/${meetingId}`),
    apiRequest<BackendBlock[]>(`/meetings/${meetingId}/blocks`),
    listGlossary(),
  ])
  return buildReviewData(detail, blocks, glossary)
}

/**
 * Valide la réunion (UC2) : passe tous les blocs `to_review` en `validated` via PATCH /blocks/:id.
 */
export async function validateMeeting(
  meetingId: string,
): Promise<{ meeting: Meeting; review: ReviewData }> {
  const current = await apiRequest<BackendBlock[]>(`/meetings/${meetingId}/blocks`)
  const toValidate = current.filter((b) => b.status !== 'validated')
  await Promise.all(
    toValidate.map((b) =>
      apiRequest<BackendBlock>(`/blocks/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'validated' }),
      }),
    ),
  )
  const [meeting, review] = await Promise.all([getMeeting(meetingId), getReview(meetingId)])
  if (!meeting) throw new Error(`Meeting ${meetingId} not found`)
  return { meeting, review }
}

/**
 * Crée ou modifie un bloc réel dans PostgreSQL (POST /meetings/:id/blocks ou PATCH /blocks/:id),
 * puis enregistre ses références/commentaires/métadonnées associées.
 */
export async function saveBlock({
  meetingId,
  block,
  references,
  comments,
}: {
  meetingId: string
  block: MinuteBlock
  speaker?: Speaker
  references?: BlockReference[]
  comments?: BlockComment[]
}): Promise<ReviewData> {
  const startTime = Math.max(0, Number(block.startSec) || 0)
  const rawEnd = block.endSec != null ? Number(block.endSec) : startTime + 10
  const endTime = rawEnd > startTime ? rawEnd : startTime + 1
  const participantId = resolveParticipantId(block.speakerId)
  const themeId = await ensureThemeId(block.theme)
  const status: 'to_review' | 'validated' = block.status === 'validated' ? 'validated' : 'to_review'

  const isExisting = /^\d+$/.test(block.id)
  let savedId: string

  if (isExisting) {
    const updated = await apiRequest<BackendBlock>(`/blocks/${block.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        start_time: startTime,
        end_time: endTime,
        text: block.text,
        participant_id: participantId,
        theme_id: themeId,
        status,
      }),
    })
    savedId = String(updated.id)
  } else {
    const created = await apiRequest<BackendBlock>(`/meetings/${meetingId}/blocks`, {
      method: 'POST',
      body: JSON.stringify({
        start_time: startTime,
        end_time: endTime,
        text: block.text,
        participant_id: participantId,
        theme_id: themeId,
        status,
      }),
    })
    savedId = String(created.id)
  }

  const extras = getExtras(meetingId)
  extras.blocks[savedId] = {
    summary: block.summary,
    decision: block.decision,
    note: block.note,
  }
  if (references) {
    extras.references = [
      ...extras.references.filter((r) => r.blockId !== savedId && r.blockId !== block.id),
      ...references.map((r) => ({ ...r, blockId: savedId })),
    ]
  }
  if (comments) {
    extras.comments = [
      ...extras.comments.filter((c) => c.blockId !== savedId && c.blockId !== block.id),
      ...comments.map((c) => ({ ...c, blockId: savedId })),
    ]
  }
  saveExtras(meetingId, extras)

  return getReview(meetingId)
}

/** Supprime un bloc réel (DELETE /blocks/:id) et ses annotations locales. */
export async function deleteBlock({
  meetingId,
  blockId,
}: {
  meetingId: string
  blockId: string
}): Promise<ReviewData> {
  if (/^\d+$/.test(blockId)) {
    await apiRequest<void>(`/blocks/${blockId}`, { method: 'DELETE' })
  }
  const extras = getExtras(meetingId)
  delete extras.blocks[blockId]
  extras.references = extras.references.filter((r) => r.blockId !== blockId)
  extras.comments = extras.comments.filter((c) => c.blockId !== blockId)
  extras.figures = extras.figures.filter((f) => f.blockId !== blockId)
  extras.actions = extras.actions.filter((a) => a.blockId !== blockId)
  saveExtras(meetingId, extras)
  return getReview(meetingId)
}

/**
 * Attribue une voix (ou les blocs non attribués) à un participant réel (UC3, écran 16) :
 * crée le participant sur la réunion s'il n'y est pas encore, puis met à jour tous ses blocs en base.
 */
export async function assignSpeaker({
  meetingId,
  speakerId,
  participant,
  mergeInto,
}: {
  meetingId: string
  speakerId: string
  participant?: Participant
  mergeInto?: string
}): Promise<{ review: ReviewData; meeting: Meeting }> {
  const detail = await apiRequest<BackendMeetingDetail>(`/meetings/${meetingId}`)
  const blocks = await apiRequest<BackendBlock[]>(`/meetings/${meetingId}/blocks`)

  let targetParticipantId: number | null = null
  if (mergeInto && /^\d+$/.test(mergeInto)) {
    targetParticipantId = Number(mergeInto)
  } else if (participant) {
    const existing = detail.participants.find(
      (p) => String(p.id) === participant.id || personKey(p.name) === personKey(participant.name),
    )
    if (existing) {
      targetParticipantId = existing.id
    } else {
      const created = await apiRequest<BackendParticipant>(`/meetings/${meetingId}/participants`, {
        method: 'POST',
        body: JSON.stringify({ name: participant.name.trim(), role: participant.jobTitle?.trim() ?? '' }),
      })
      targetParticipantId = created.id
    }
  } else {
    throw new Error('Nothing to assign')
  }

  const affected = blocks.filter((b) =>
    speakerId === 'unassigned' ? b.participant === null : String(b.participant?.id ?? '') === speakerId,
  )

  await Promise.all(
    affected.map((b) =>
      apiRequest<BackendBlock>(`/blocks/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ participant_id: targetParticipantId }),
      }),
    ),
  )

  const [meeting, review] = await Promise.all([getMeeting(meetingId), getReview(meetingId)])
  if (!meeting) throw new Error(`Meeting ${meetingId} not found`)
  return { meeting, review }
}

/** Enregistre ou modifie une action liée à une réunion (UC6). */
export async function saveAction({
  meetingId,
  action,
  owner,
}: {
  meetingId: string
  action: Omit<ActionItem, 'ownerId'>
  owner: Participant
}): Promise<ReviewData> {
  const detail = await apiRequest<BackendMeetingDetail>(`/meetings/${meetingId}`)
  let participant = detail.participants.find(
    (p) => String(p.id) === owner.id || personKey(p.name) === personKey(owner.name),
  )
  if (!participant) {
    participant = await apiRequest<BackendParticipant>(`/meetings/${meetingId}/participants`, {
      method: 'POST',
      body: JSON.stringify({ name: owner.name.trim(), role: owner.jobTitle?.trim() ?? '' }),
    })
  }

  const saved: ActionItem = { ...action, ownerId: String(participant.id) }
  const extras = getExtras(meetingId)
  const exists = extras.actions.some((a) => a.id === action.id)
  extras.actions = exists
    ? extras.actions.map((a) => (a.id === action.id ? saved : a))
    : [...extras.actions, saved]
  saveExtras(meetingId, extras)

  return getReview(meetingId)
}

export async function deleteAction({
  meetingId,
  actionId,
}: {
  meetingId: string
  actionId: string
}): Promise<ReviewData> {
  const extras = getExtras(meetingId)
  extras.actions = extras.actions.filter((a) => a.id !== actionId)
  saveExtras(meetingId, extras)
  return getReview(meetingId)
}
