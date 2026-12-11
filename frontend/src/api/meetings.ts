import {
  ApiError,
  apiRequest,
  colorForKey,
  personKey,
  readJsonStorage,
  writeJsonStorage,
} from './client'
import type {
  CaptureSettings,
  Meeting,
  MeetingDocument,
  MeetingSource,
  MeetingStatus,
  NewMeetingInput,
  Participant,
} from './types'

export interface BackendParticipant {
  id: number
  name: string
  role: string
}

export interface BackendMeetingOut {
  id: number
  title: string
  meeting_date: string
  agenda: string
  video_filename: string | null
  has_video: boolean
}

export interface BackendMeetingDetail extends BackendMeetingOut {
  participants: BackendParticipant[]
}

export interface BackendTheme {
  id: number
  name: string
}

export interface BackendBlock {
  id: number
  meeting_id: number
  start_time: number
  end_time: number
  text: string
  status: 'to_review' | 'validated'
  participant: BackendParticipant | null
  theme: BackendTheme | null
}

/** Métadonnées d'interface complémentaires (non encore stockées en SQL) indexées par ID de réunion backend. */
export interface LocalMeetingMeta {
  time?: string
  source?: MeetingSource
  statusOverride?: 'scheduled' | 'recording'
  durationSec?: number | null
  blocksDrafted?: number
  startedBy?: string
  documents?: MeetingDocument[]
  capture?: CaptureSettings
}

const META_STORAGE_KEY = 'ereunion.meetingMeta'

function readAllMeta(): Record<string, LocalMeetingMeta> {
  return readJsonStorage<Record<string, LocalMeetingMeta>>(META_STORAGE_KEY, {})
}

export function getMeetingMeta(id: string): LocalMeetingMeta {
  return readAllMeta()[id] ?? {}
}

export function patchMeetingMeta(id: string, patch: Partial<LocalMeetingMeta>): LocalMeetingMeta {
  const all = readAllMeta()
  const next = { ...(all[id] ?? {}), ...patch }
  all[id] = next
  writeJsonStorage(META_STORAGE_KEY, all)
  return next
}

export function clearMeetingMeta(id: string): void {
  const all = readAllMeta()
  delete all[id]
  writeJsonStorage(META_STORAGE_KEY, all)
}

export function mapBackendParticipant(p: BackendParticipant): Participant {
  return {
    id: String(p.id),
    name: p.name,
    color: colorForKey(p.name),
    jobTitle: p.role || undefined,
  }
}

function parseAgendaLines(agenda: string): string[] {
  return agenda
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function deriveMeeting(detail: BackendMeetingDetail, blocks: BackendBlock[]): Meeting {
  const id = String(detail.id)
  const meta = getMeetingMeta(id)
  const agenda = parseAgendaLines(detail.agenda || '')
  const participants = detail.participants.map(mapBackendParticipant)
  const blocksToReview = blocks.filter((b) => b.status !== 'validated').length
  const maxBlockEnd = blocks.reduce((max, b) => Math.max(max, b.end_time), 0)
  const durationSec =
    meta.durationSec && meta.durationSec > 0
      ? Math.max(meta.durationSec, maxBlockEnd)
      : maxBlockEnd > 0
        ? Math.ceil(maxBlockEnd)
        : null

  let status: MeetingStatus
  if (meta.statusOverride === 'recording') {
    status = 'recording'
  } else if (meta.statusOverride === 'scheduled' && !detail.has_video && blocks.length === 0) {
    status = 'scheduled'
  } else if (blocks.length > 0 && blocksToReview === 0) {
    status = 'validated'
  } else {
    status = 'to_review'
  }

  const time = meta.time ?? '09:00'
  const startsAt = `${detail.meeting_date}T${time}:00`
  const source: MeetingSource = meta.source ?? (detail.has_video ? 'import' : 'live')

  return {
    id,
    title: detail.title,
    agendaCount: agenda.length,
    agenda,
    startsAt,
    durationSec,
    participants,
    source,
    status,
    blocksToReview,
    blocksDrafted: meta.blocksDrafted ?? blocks.length,
    startedBy: meta.startedBy,
    documents: meta.documents ?? [],
    capture: meta.capture,
    hasVideo: detail.has_video,
    videoFilename: detail.video_filename,
  }
}

async function fetchMeetingWithBlocks(id: string): Promise<Meeting | null> {
  try {
    const [detail, blocks] = await Promise.all([
      apiRequest<BackendMeetingDetail>(`/meetings/${id}`),
      apiRequest<BackendBlock[]>(`/meetings/${id}/blocks`),
    ])
    return deriveMeeting(detail, blocks)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

/** Liste toutes les réunions réelles depuis PostgreSQL (GET /meetings + détails + blocs). */
export async function listMeetings(): Promise<Meeting[]> {
  const summaries = await apiRequest<BackendMeetingOut[]>('/meetings')
  const meetings = await Promise.all(summaries.map((m) => fetchMeetingWithBlocks(String(m.id))))
  return meetings
    .filter((m): m is Meeting => m !== null)
    .sort((a, b) =>
      a.status === 'recording' ? -1 : b.status === 'recording' ? 1 : b.startsAt.localeCompare(a.startsAt),
    )
}

/** Une réunion réelle par son identifiant ; null si elle n'existe pas. */
export async function getMeeting(id: string): Promise<Meeting | null> {
  if (!/^\d+$/.test(id)) return null
  return fetchMeetingWithBlocks(id)
}

/** Liste dédoublonnée des participants réels déjà rencontrés dans les réunions (par nom normalisé). */
export async function listKnownParticipants(): Promise<Participant[]> {
  const meetings = await listMeetings()
  const byKey = new Map<string, Participant>()
  for (const m of meetings) {
    for (const p of m.participants) {
      const key = personKey(p.name)
      if (!byKey.has(key)) {
        byKey.set(key, {
          id: key,
          name: p.name,
          color: colorForKey(p.name),
          jobTitle: p.jobTitle,
        })
      } else if (!byKey.get(key)!.jobTitle && p.jobTitle) {
        byKey.get(key)!.jobTitle = p.jobTitle
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Modifie une réunion (titre, date, ordre du jour, participants) sur le backend. */
export async function updateMeeting({
  id,
  patch,
}: {
  id: string
  patch: Partial<Meeting>
}): Promise<Meeting> {
  const payload: Record<string, unknown> = {}
  if (patch.title !== undefined) payload.title = patch.title.trim()
  if (patch.startsAt !== undefined) {
    payload.meeting_date = patch.startsAt.slice(0, 10)
    patchMeetingMeta(id, { time: patch.startsAt.slice(11, 16) || '09:00' })
  }
  if (patch.agenda !== undefined) payload.agenda = patch.agenda.join('\n')

  if (Object.keys(payload).length > 0) {
    await apiRequest<BackendMeetingDetail>(`/meetings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  if (patch.participants !== undefined) {
    const current = await apiRequest<BackendMeetingDetail>(`/meetings/${id}`)
    const existingIds = new Set(current.participants.map((p) => String(p.id)))
    const nextIds = new Set(patch.participants.map((p) => p.id))

    // Ajoute les nouveaux participants
    for (const p of patch.participants) {
      if (!existingIds.has(p.id)) {
        await apiRequest<BackendParticipant>(`/meetings/${id}/participants`, {
          method: 'POST',
          body: JSON.stringify({ name: p.name.trim(), role: p.jobTitle?.trim() ?? '' }),
        })
      }
    }
    // Retire ceux supprimés
    for (const p of current.participants) {
      if (!nextIds.has(String(p.id))) {
        await apiRequest<void>(`/meetings/${id}/participants/${p.id}`, { method: 'DELETE' })
      }
    }
  }

  const metaPatch: Partial<LocalMeetingMeta> = {}
  if (patch.documents !== undefined) metaPatch.documents = patch.documents
  if (patch.capture !== undefined) metaPatch.capture = patch.capture
  if (patch.durationSec !== undefined) metaPatch.durationSec = patch.durationSec
  if (patch.source !== undefined) metaPatch.source = patch.source
  if (Object.keys(metaPatch).length > 0) patchMeetingMeta(id, metaPatch)

  const updated = await fetchMeetingWithBlocks(id)
  if (!updated) throw new Error(`Meeting ${id} not found`)
  return updated
}

export async function addMeetingParticipant({
  meetingId,
  name,
  jobTitle,
}: {
  meetingId: string
  name: string
  jobTitle?: string
}): Promise<Participant> {
  const dto = await apiRequest<BackendParticipant>(`/meetings/${meetingId}/participants`, {
    method: 'POST',
    body: JSON.stringify({ name: name.trim(), role: jobTitle?.trim() ?? '' }),
  })
  return mapBackendParticipant(dto)
}

export async function removeMeetingParticipant({
  meetingId,
  participantId,
}: {
  meetingId: string
  participantId: string
}): Promise<void> {
  await apiRequest<void>(`/meetings/${meetingId}/participants/${participantId}`, {
    method: 'DELETE',
  })
}

export async function uploadMeetingVideo({
  id,
  file,
}: {
  id: string
  file: File
}): Promise<Meeting> {
  const formData = new FormData()
  formData.append('file', file)
  await apiRequest<BackendMeetingDetail>(`/meetings/${id}/video`, {
    method: 'POST',
    body: formData,
  })
  patchMeetingMeta(id, { source: 'import', statusOverride: undefined })
  const updated = await fetchMeetingWithBlocks(id)
  if (!updated) throw new Error(`Meeting ${id} not found`)
  return updated
}

export function setMeetingDuration(id: string, durationSec: number): void {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return
  patchMeetingMeta(id, { durationSec: Math.round(durationSec) })
}

/**
 * Lance l'enregistrement en direct (écran 04 -> 05).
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
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  patchMeetingMeta(id, {
    statusOverride: 'recording',
    source: 'live',
    time: `${hh}:${mm}`,
    capture,
    startedBy,
    blocksDrafted: 0,
  })
  const updated = await fetchMeetingWithBlocks(id)
  if (!updated) throw new Error(`Meeting ${id} not found`)
  return updated
}

/**
 * Arrête l'enregistrement en direct (écran 05 -> 07) : passe la réunion en relecture.
 */
export async function stopRecording({
  id,
  durationSec,
  blocksDrafted,
}: {
  id: string
  durationSec: number
  blocksDrafted: number
  blocksToReview: number
}): Promise<Meeting> {
  patchMeetingMeta(id, {
    statusOverride: undefined,
    durationSec: Math.max(1, Math.round(durationSec)),
    blocksDrafted,
  })
  const updated = await fetchMeetingWithBlocks(id)
  if (!updated) throw new Error(`Meeting ${id} not found`)
  return updated
}

export async function retryProcessing(id: string): Promise<Meeting> {
  patchMeetingMeta(id, { statusOverride: undefined })
  const updated = await fetchMeetingWithBlocks(id)
  if (!updated) throw new Error(`Meeting ${id} not found`)
  return updated
}

/**
 * Crée une réunion réelle sur POST /meetings, ajoute ses participants (POST /meetings/:id/participants)
 * et téléverse la vidéo réelle (POST /meetings/:id/video) si le mode « import » est utilisé.
 */
export async function createMeeting(input: NewMeetingInput): Promise<Meeting> {
  const created = await apiRequest<BackendMeetingDetail>('/meetings', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title.trim(),
      meeting_date: input.startsAt.slice(0, 10),
      agenda: input.agenda.join('\n'),
    }),
  })
  const id = String(created.id)

  for (const p of input.participants) {
    await apiRequest<BackendParticipant>(`/meetings/${id}/participants`, {
      method: 'POST',
      body: JSON.stringify({ name: p.name.trim(), role: p.jobTitle?.trim() ?? '' }),
    })
  }

  const hasUploadedFile = Boolean(input.source === 'import' && !input.scheduleOnly && input.importFile)
  if (hasUploadedFile && input.importFile) {
    const formData = new FormData()
    formData.append('file', input.importFile)
    await apiRequest<BackendMeetingDetail>(`/meetings/${id}/video`, {
      method: 'POST',
      body: formData,
    })
  }

  patchMeetingMeta(id, {
    time: input.startsAt.slice(11, 16) || '09:00',
    source: input.source,
    statusOverride: hasUploadedFile ? undefined : 'scheduled',
    documents: input.documents,
    capture: input.capture,
  })

  const full = await fetchMeetingWithBlocks(id)
  if (!full) throw new Error(`Meeting ${id} not found`)
  return full
}

/** Supprime une réunion côté backend (admin uniquement). */
export async function deleteMeeting(id: string): Promise<void> {
  await apiRequest<void>(`/meetings/${id}`, { method: 'DELETE' })
  clearMeetingMeta(id)
}
