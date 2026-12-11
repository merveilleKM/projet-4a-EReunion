import type { LiveSession, MinuteBlock, ReviewData } from '../types'
import { scriptSpeakers, steeringCommitteeSession } from './live'

/**
 * Données de relecture (écran 07).
 * - Réunion enregistrée dans l'application : on part de sa session en direct.
 * - Sinon (réunions de démonstration) : le compte rendu du Figma, 1h04 et 14 blocs.
 */

const s = (clock: string) => {
  const [h, m, sec] = clock.split(':').map(Number)
  return h! * 3600 + m! * 60 + sec!
}

/** Date AAAA-MM-JJ à `n` jours d'aujourd'hui (négatif = passé). */
export function daysFromToday(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Nombre de phrases prononcées par chaque intervenant. */
function withInterventions(session: LiveSession, counts?: Record<string, number>) {
  return session.speakers.map((sp) => ({
    ...sp,
    interventions: counts?.[sp.id] ?? session.lines.filter((l) => l.speakerId === sp.id).length,
  }))
}

/** Après l'arrêt : les blocs « en cours » deviennent « à relire », les alertes deviennent des écarts / termes. */
export function reviewFromSession(session: LiveSession, durationSec: number): ReviewData {
  const blocks = session.blocks.map((b) =>
    b.status === 'live' ? { ...b, status: 'to_review' as const, endSec: Math.max(b.startSec, durationSec) } : b,
  )
  return {
    durationSec,
    speakers: withInterventions(session),
    lines: session.lines,
    blocks,
    glossary: session.alerts.flatMap((a) =>
      a.kind === 'abbreviation' ? [{ term: a.term, definition: '', status: 'to_confirm' as const }] : [],
    ),
    references: [],
    comments: [],
    figures: session.alerts.flatMap((a) => {
      if (a.kind !== 'figure') return []
      const block = blocks.find((b) => b.text.includes(a.said))
      return block ? [{ id: a.id, blockId: block.id, said: a.said, file: a.file, reference: a.reference, gap: a.gap }] : []
    }),
    actions: [],
  }
}

/** « Weekly steering committee » une fois terminée, comme sur l'écran 07 du Figma. */
export function steeringCommitteeReview(): ReviewData {
  const live = steeringCommitteeSession()
  const block = (b: Partial<MinuteBlock> & Pick<MinuteBlock, 'id' | 'startSec' | 'endSec' | 'speakerId' | 'text'>): MinuteBlock => ({
    comments: 0,
    references: 0,
    status: 'to_review',
    ...b,
  })

  const blocks: MinuteBlock[] = [
    ...live.blocks.slice(0, 8).map((b) => (b.id === 'b8' ? { ...b, comments: 2 } : b)),
    block({
      id: 'b9',
      startSec: s('00:41:40'),
      endSec: s('00:42:13'),
      speakerId: 'spk-unknown',
      theme: 'logistics',
      summary: 'Batch 2 CAPEX not confirmed; Karim calls the supplier.',
      text: 'From the supplier side, the CAPEX for batch 2 is still not confirmed. Karim will call them this afternoon and come back with a delivery date on Friday.',
      comments: 1,
      references: 1,
    }),
    block({
      id: 'b10',
      startSec: s('00:42:14'),
      endSec: s('00:43:02'),
      speakerId: 'spk-alice',
      theme: 'budget',
      comments: 1,
      text: 'Decision: the extra 10 k€ is validated if the supplier confirms delivery before 15 December.',
    }),
    block({
      id: 'b11',
      startSec: s('00:43:03'),
      endSec: s('00:51:40'),
      speakerId: 'spk-karim',
      theme: 'planning',
      text: 'January staffing: two extra people are needed on the stands; job requests open this week.',
    }),
    block({ id: 'b12', startSec: s('00:51:41'), endSec: s('00:56:20'), speakerId: 'spk-sophie', theme: 'marketing', status: 'validated', text: 'The agency brief for the TV spot is scheduled for next Monday.' }),
    block({ id: 'b13', startSec: s('00:56:21'), endSec: s('01:00:05'), speakerId: 'spk-marc', theme: 'logistics', status: 'validated', text: 'Warehouse capacity is sufficient for batch 2 if delivery happens before mid-December.' }),
    block({ id: 'b14', startSec: s('01:00:06'), endSec: s('01:04:12'), speakerId: 'spk-alice', theme: 'planning', status: 'validated', text: 'Next steering committee on 19 November; same agenda plus the staffing plan.' }),
  ]

  const talk: Record<string, number> = {
    'spk-marc': s('00:18:37'),
    'spk-sophie': s('00:15:24'),
    'spk-alice': s('00:14:07'),
    'spk-karim': s('00:09:38'),
    'spk-unknown': s('00:06:24'),
  }
  const interventions = { 'spk-marc': 11, 'spk-sophie': 9, 'spk-alice': 12, 'spk-karim': 6, 'spk-unknown': 4 }

  return {
    durationSec: s('01:04:12'),
    speakers: withInterventions({ ...live, speakers: scriptSpeakers().map((sp) => ({ ...sp, talkSec: talk[sp.id] ?? 0 })) }, interventions),
    lines: [
      ...live.lines,
      { id: 'l7', atSec: s('00:42:20'), speakerId: 'spk-alice', text: 'So the extra 10 k€ is validated if the supplier confirms delivery before 15 December.' },
      { id: 'l8', atSec: s('00:43:10'), speakerId: 'spk-karim', text: 'For January staffing, we still need two people on the stands.' },
      { id: 'l9', atSec: s('00:51:45'), speakerId: 'spk-sophie', text: 'We brief the agency on the TV spot next Monday.' },
      { id: 'l10', atSec: s('00:56:30'), speakerId: 'spk-marc', text: 'The warehouse can take batch 2 if it arrives before mid-December.' },
      { id: 'l11', atSec: s('01:00:10'), speakerId: 'spk-alice', text: 'Next committee on the 19th, same agenda plus the staffing plan.' },
    ],
    blocks,
    glossary: [
      { term: 'CAPEX', definition: 'Capital expenditure', status: 'to_confirm' },
      { term: 'Q4', definition: 'Fourth quarter of the year', status: 'confirmed' },
      { term: 'k€', definition: 'Thousands of euros', status: 'confirmed' },
      { term: 'KPI', definition: 'Key performance indicator', status: 'confirmed' },
    ],
    references: [
      { id: 'r1', blockId: 'b2', document: 'Budget_Q4_2026.xlsx', location: 'Q3 closing' },
      { id: 'r2', blockId: 'b6', document: 'Budget_Q4_2026.xlsx', location: 'Forecast · C12' },
      { id: 'r3', blockId: 'b8', document: 'Budget_Q4_2026.xlsx', location: 'TV campaign · 120 k€' },
      { id: 'r4', blockId: 'b9', document: 'Supplier_contract_batch2.pdf', location: 'p. 4' },
    ],
    // Un commentaire par compteur affiché sur les cartes (b3 : 2, b6 : 1, b8 : 2, b9 : 1, b10 : 1)
    comments: [
      { id: 'c1', blockId: 'b3', author: 'Alice Dupont', at: '2026-11-12T10:31:00Z', text: 'Add the figure for the previous quarter.' },
      { id: 'c2', blockId: 'b3', author: 'Sophie Martin', at: '2026-11-12T10:44:00Z', text: 'Done in the attached report.' },
      { id: 'c3', blockId: 'b6', author: 'Marc Lefèvre', at: '2026-11-12T10:52:00Z', text: 'Confirmed with the finance team.' },
      { id: 'c4', blockId: 'b8', author: 'Marc Lefèvre', at: '2026-11-12T11:02:00Z', text: 'The budget file says 120 k€, not 130 k€.' },
      { id: 'c5', blockId: 'b8', author: 'Sophie Martin', at: '2026-11-12T11:09:00Z', text: 'Right, 130 k€ includes the agency fees.' },
      { id: 'c6', blockId: 'b9', author: 'Olivier Mogonel', at: '2026-11-12T11:20:00Z', text: 'Ask Karim to add the date to the action list.' },
      { id: 'c7', blockId: 'b10', author: 'Alice Dupont', at: '2026-11-12T11:25:00Z', text: 'Check the deadline with the supplier.' },
    ],
    figures: [{ id: 'f1', blockId: 'b8', said: '130 k€', file: 'Budget_Q4_2026.xlsx', reference: '120 k€', gap: '+8%' }],
    // Échéances des actions ouvertes calculées depuis aujourd'hui : la démo garde une seule action en retard
    actions: [
      { id: 'a1', blockId: 'b9', text: 'Call the supplier and confirm the batch 2 delivery date', ownerId: 'spk-karim', due: daysFromToday(2), status: 'in_progress' },
      { id: 'a4', blockId: 'b8', text: 'Send the revised TV campaign budget (130 k€)', ownerId: 'spk-sophie', due: daysFromToday(7) },
      { id: 'a2', blockId: 'b10', text: 'Update the budget file with the extra 10 k€', ownerId: 'spk-marc', due: daysFromToday(10) },
      { id: 'a3', blockId: 'b11', text: 'Open the job requests for January staffing', ownerId: 'spk-alice', due: daysFromToday(12), status: 'in_progress' },
    ],
  }
}
