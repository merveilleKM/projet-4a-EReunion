import type { GlossaryTerm } from '../types'

/**
 * Glossaire partagé par toutes les réunions (écran 14). Les 6 premiers termes reprennent le Figma,
 * Q4 et k€ viennent de l'onglet « Glossaire » de l'écran 07.
 * `demo` : usages affichés dans le Figma. Les réunions de démonstration n'ont pas de
 * transcription complète ; pour les autres termes, les usages sont comptés dans les blocs.
 * Ce tableau est modifié par api/glossary.ts.
 */
export interface GlossaryEntry extends GlossaryTerm {
  id: string
  demo?: { uses: number; meetingIds: string[] }
}

export const mockGlossary: GlossaryEntry[] = [
  { id: 'g1', term: 'CAPEX', definition: 'Capital expenditure — long-term investment spending', status: 'to_confirm', demo: { uses: 7, meetingIds: ['m12', 'm4'] } },
  { id: 'g2', term: 'KPI', definition: 'Key performance indicator', status: 'confirmed', demo: { uses: 23, meetingIds: ['m12', 'm3', 'm5', 'm6', 'm14'] } },
  { id: 'g3', term: 'TVA', definition: 'Value-added tax (French: taxe sur la valeur ajoutée)', status: 'confirmed', demo: { uses: 4, meetingIds: ['m5'] } },
  { id: 'g4', term: 'ROI', definition: 'Return on investment', status: 'confirmed', demo: { uses: 9, meetingIds: ['m6', 'm3'] } },
  { id: 'g5', term: 'SLA', definition: 'Service level agreement', status: 'to_confirm', demo: { uses: 3, meetingIds: ['m4'] } },
  { id: 'g6', term: 'GDPR', definition: 'General Data Protection Regulation', status: 'confirmed', demo: { uses: 2, meetingIds: ['m12'] } },
  { id: 'g7', term: 'Q4', definition: 'Fourth quarter of the year', status: 'confirmed' },
  { id: 'g8', term: 'k€', definition: 'Thousands of euros', status: 'confirmed' },
]

/** Termes supprimés par l'admin : l'IA ne les propose plus. */
export const rejectedTerms = new Set<string>()

export const sameTerm = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Abréviations détectées pendant une réunion : les nouvelles arrivent « à confirmer ». */
export function registerDetected(terms: GlossaryTerm[]) {
  for (const { term, definition } of terms) {
    if (rejectedTerms.has(term.toLowerCase()) || mockGlossary.some((g) => sameTerm(g.term, term))) continue
    mockGlossary.unshift({ id: `g-${term}-${Date.now()}`, term, definition, status: 'to_confirm' })
  }
}
