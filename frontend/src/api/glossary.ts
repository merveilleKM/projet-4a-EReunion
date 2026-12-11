import { countAbbreviation } from '@/lib/abbreviations'
import { plainText } from '@/lib/markdown'
import { readJsonStorage, writeJsonStorage } from './client'
import { listMeetings } from './meetings'
import { getReview } from './review'
import { listSearchableMeetings } from './search'
import type { GlossaryRow, GlossaryTerm } from './types'

/**
 * Glossaire des abréviations (écran 14), persisté en localStorage en attendant un endpoint SQL dédié,
 * avec comptage réel des occurrences dans les blocs PostgreSQL.
 */
export class TermTakenError extends Error {}

interface StoredGlossaryEntry extends GlossaryTerm {
  id: string
}

const STORAGE_KEY = 'ereunion.glossary'

const DEFAULT_TERMS: StoredGlossaryEntry[] = [
  { id: 'g-kpi', term: 'KPI', definition: 'Key Performance Indicator', status: 'confirmed' },
  { id: 'g-roi', term: 'ROI', definition: 'Return on Investment', status: 'confirmed' },
  { id: 'g-capex', term: 'CAPEX', definition: 'Capital Expenditure', status: 'confirmed' },
  { id: 'g-opex', term: 'OPEX', definition: 'Operational Expenditure', status: 'confirmed' },
  { id: 'g-sla', term: 'SLA', definition: 'Service Level Agreement', status: 'confirmed' },
]

const sameTerm = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function readGlossary(): StoredGlossaryEntry[] {
  const saved = readJsonStorage<StoredGlossaryEntry[] | null>(STORAGE_KEY, null)
  if (saved) return saved
  writeJsonStorage(STORAGE_KEY, DEFAULT_TERMS)
  return [...DEFAULT_TERMS]
}

function writeGlossary(entries: StoredGlossaryEntry[]): void {
  writeJsonStorage(STORAGE_KEY, entries)
}

/** Termes et définitions seulement : pour les infobulles des blocs. */
export async function listGlossary(): Promise<GlossaryTerm[]> {
  return readGlossary().map(({ term, definition, status }) => ({ term, definition, status }))
}

const sentenceWith = (text: string, term: string) =>
  text.split(/(?<=[.!?…])\s+/).find((s) => countAbbreviation(s, term) > 0)

/** Glossaire avec les réunions réelles et le nombre d'occurrences de chaque terme. */
export async function listGlossaryUsage(): Promise<GlossaryRow[]> {
  const [meetings, searchable] = await Promise.all([listMeetings(), listSearchableMeetings()])
  const contents = await Promise.all(
    searchable.map(async (m) => ({
      id: m.id,
      texts: (await getReview(m.id)).blocks.map((b) => plainText(b.text)),
    })),
  )

  return readGlossary().map(({ id, term, definition, status }) => {
    const found = contents
      .map((m) => ({ id: m.id, uses: m.texts.reduce((sum, x) => sum + countAbbreviation(x, term), 0) }))
      .filter((m) => m.uses > 0)
    return {
      id,
      term,
      definition,
      status,
      uses: found.reduce((sum, m) => sum + m.uses, 0),
      meetings: found.flatMap(({ id: meetingId }) => {
        const m = meetings.find((x) => x.id === meetingId)
        return m ? [{ id: m.id, title: m.title }] : []
      }),
      example: contents
        .flatMap((m) => m.texts)
        .map((x) => sentenceWith(x, term))
        .find(Boolean),
    }
  })
}

export async function saveTerm({
  id,
  term,
  definition,
}: {
  id?: string
  term: string
  definition: string
}): Promise<GlossaryTerm> {
  const list = readGlossary()
  if (list.some((g) => g.id !== id && sameTerm(g.term, term))) throw new TermTakenError(term)
  const existing = list.find((g) => g.id === id)
  if (id && !existing) throw new Error(`Unknown term ${id}`)
  const saved: StoredGlossaryEntry = {
    id: id ?? `g-${Date.now()}`,
    term: term.trim(),
    definition: definition.trim(),
    status: 'confirmed',
  }
  const next = existing ? list.map((g) => (g.id === id ? saved : g)) : [saved, ...list]
  writeGlossary(next)
  return { term: saved.term, definition: saved.definition, status: saved.status }
}

export async function deleteTerm({ id }: { id: string }): Promise<void> {
  const list = readGlossary()
  const next = list.filter((g) => g.id !== id)
  if (next.length === list.length) throw new Error(`Unknown term ${id}`)
  writeGlossary(next)
}
