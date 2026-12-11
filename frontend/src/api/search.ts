import { periodStart, type Period } from '@/lib/period'
import { plainText } from '@/lib/markdown'
import { listMeetings } from './meetings'
import { notionGroups } from './mock/notions'
import { getReview, hasOwnContent } from './review'
import type { Meeting, MeetingStatus, MinuteBlock, Speaker, ThemeKey } from './types'

/**
 * Recherche dans les comptes rendus (UC5, écran 09). Version fictive dans le navigateur.
 * Avec le backend : GET /api/search?q=…&mode=…&speaker=…  (index plein texte + sémantique).
 */
export type SearchMode = 'notion' | 'keyword'

export interface SearchFilters {
  q: string
  mode: SearchMode
  /** id du participant */
  speaker?: string
  theme?: ThemeKey
  period: Period
  meetingId?: string
}

/** Passage surligné : [début, fin[ dans `text`. */
export type Range = [number, number]

export interface SearchHit {
  meeting: Pick<Meeting, 'id' | 'title' | 'startsAt'>
  block: MinuteBlock
  /** Texte du bloc sans mise en forme. */
  text: string
  speaker?: Speaker
  /** exact = tous les mots cherchés sont présents · similar = même idée, autres mots */
  kind: 'exact' | 'similar'
  ranges: Range[]
}

export interface SearchResponse {
  hits: SearchHit[]
  exact: number
  similar: number
  /** Notions proches de la recherche (panneau de droite). */
  notions: string[]
}

const SEARCHABLE: MeetingStatus[] = ['finalizing', 'to_review', 'validated']
const STOP_WORDS = new Set(['the', 'and', 'for', 'les', 'des', 'une', 'aux', 'est', 'with', 'avec', 'dans', 'pour'])
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Minuscules sans accents, caractère par caractère (les positions restent les mêmes). */
const fold = (s: string) => [...s].map((c) => c.normalize('NFD')[0]!.toLowerCase()).join('')

const tokens = (s: string) =>
  fold(s)
    .split(/[^\p{L}\p{N}€]+/u)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))

/** Positions où `needle` apparaît en début de mot dans `haystack` (tous deux « pliés »). */
function occurrences(haystack: string, needle: string): Range[] {
  const found: Range[] = []
  let i = haystack.indexOf(needle)
  while (needle && i !== -1) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(haystack[i - 1]!)) found.push([i, i + needle.length])
    i = haystack.indexOf(needle, i + 1)
  }
  return found
}

/** Fusionne les passages qui se chevauchent ou ne sont séparés que par des espaces. */
function merge(ranges: Range[], text: string): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0])
  const out: Range[] = []
  for (const r of sorted) {
    const last = out[out.length - 1]
    if (last && (r[0] <= last[1] || !text.slice(last[1], r[0]).trim())) last[1] = Math.max(last[1], r[1])
    else out.push([...r])
  }
  return out
}

/** Groupes de notions qui partagent au moins un mot avec la recherche. */
function relatedGroups(q: string) {
  const words = new Set(tokens(q).filter((w) => w.length >= 3))
  return notionGroups.filter((g) => [...g.notions, ...g.terms].some((e) => tokens(e).some((w) => words.has(w))))
}

/** Réunions dans lesquelles on peut chercher (filtre « Réunion »). */
export async function listSearchableMeetings(): Promise<Meeting[]> {
  const meetings = await listMeetings()
  return meetings.filter((m) => SEARCHABLE.includes(m.status) && hasOwnContent(m.id))
}

export async function searchMinutes(filters: SearchFilters): Promise<SearchResponse> {
  await delay(250)
  const words = tokens(filters.q)
  const groups = filters.mode === 'notion' ? relatedGroups(filters.q) : []
  const expressions = [...new Set(groups.flatMap((g) => [...g.notions, ...g.terms]).map(fold))]
  const since = periodStart(filters.period)

  const meetings = (await listSearchableMeetings()).filter(
    (m) => (!filters.meetingId || m.id === filters.meetingId) && (!since || new Date(m.startsAt) >= since),
  )
  const reviews = await Promise.all(meetings.map((m) => getReview(m.id)))

  const hits: SearchHit[] = []
  meetings.forEach((meeting, i) => {
    const review = reviews[i]!
    for (const block of review.blocks) {
      const speaker = review.speakers.find((s) => s.id === block.speakerId)
      if (filters.theme && block.theme !== filters.theme) continue
      if (filters.speaker && speaker?.participantId !== filters.speaker) continue

      const text = plainText(block.text)
      const folded = fold(text)
      const wordRanges = words.map((w) => occurrences(folded, w))
      const notionRanges = expressions.flatMap((e) => occurrences(folded, e))
      const exact = words.length > 0 && wordRanges.every((r) => r.length > 0)
      if (!exact && notionRanges.length === 0) continue

      hits.push({
        meeting: { id: meeting.id, title: meeting.title, startsAt: meeting.startsAt },
        block,
        text,
        speaker,
        kind: exact ? 'exact' : 'similar',
        ranges: merge([...(exact ? wordRanges.flat() : []), ...notionRanges], text),
      })
    }
  })

  // Correspondances exactes d'abord, puis réunions les plus récentes, puis ordre de la réunion
  hits.sort(
    (a, b) =>
      Number(b.kind === 'exact') - Number(a.kind === 'exact') ||
      b.meeting.startsAt.localeCompare(a.meeting.startsAt) ||
      a.block.startSec - b.block.startSec,
  )

  const query = fold(filters.q.trim())
  return {
    hits,
    exact: hits.filter((h) => h.kind === 'exact').length,
    similar: hits.filter((h) => h.kind === 'similar').length,
    notions: [...new Set(groups.flatMap((g) => g.notions))].filter((n) => fold(n) !== query).slice(0, 6),
  }
}
