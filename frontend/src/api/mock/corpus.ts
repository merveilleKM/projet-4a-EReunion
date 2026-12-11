import type { ActionItem, BlockStatus, MinuteBlock, ReviewData, ThemeKey } from '../types'
import { people } from './participants'
import { daysFromToday } from './review'

/**
 * Comptes rendus de démonstration d'autres réunions, pour que la recherche (écran 09)
 * et la relecture (écran 07) aient un contenu propre à chaque réunion.
 * Les passages du Figma « Search » viennent d'ici (m3, m4, m5).
 */
type Person = keyof typeof people
type Passage = [start: string, end: string, who: Person, theme: ThemeKey, text: string, status?: BlockStatus, decision?: boolean]

const corpus: Record<string, Passage[]> = {
  // Product launch review — 10 Nov 2026
  m3: [
    ['00:02:10', '00:09:40', 'alice', 'planning', 'Launch date confirmed for 12 January; the press kit is ready.', 'validated'],
    ['00:09:41', '00:21:15', 'julie', 'marketing', 'The new landing page tested well: sign-ups up 12% in the beta group.'],
    ['00:21:16', '00:34:02', 'marc', 'budget', 'Launch budget at 240 k€, of which 130 k€ for the TV campaign.'],
    ['00:34:03', '00:47:30', 'sophie', 'marketing', 'Influencer partnerships signed with three creators for the launch week.'],
    ['00:47:31', '01:02:30', 'julie', 'planning', 'The onboarding tutorial still misses two screens; delivery planned for 20 December.'],
    ['01:02:31', '01:10:12', 'sophie', 'planning', 'The parts will arrive later than planned, so the TV spot may need to move to January.'],
    ['01:10:13', '01:29:40', 'alice', 'risks', 'If the TV spot moves, the launch keeps its date but the campaign starts one week later.'],
  ],
  // Supplier negotiation — batch 2 — 06 Nov 2026
  m4: [
    ['00:01:30', '00:12:04', 'karim', 'logistics', 'Batch 2 is confirmed for production; the supplier asks for a 30% deposit.'],
    ['00:12:05', '00:20:40', 'marc', 'logistics', 'If the supplier delay goes beyond two weeks, we apply the penalty clause of the contract.'],
    ['00:20:41', '00:31:10', 'marc', 'budget', 'The 30% deposit is accepted if the unit price stays at 41 €.'],
    ['00:31:11', '00:44:50', 'karim', 'planning', 'Karim sends the signed order on Monday and asks for a weekly shipping report.'],
  ],
  // Q4 budget arbitration — 05 Nov 2026
  m5: [
    ['00:03:00', '00:14:20', 'marc', 'budget', 'Q4 spending is 4% over budget, mainly because of the TV campaign.'],
    ['00:14:21', '00:33:47', 'olivier', 'budget', 'Travel costs are frozen until the end of the year; trainings are kept.'],
    ['00:33:48', '00:45:10', 'alice', 'risks', 'Main risk for Q1: our provider cannot ship on time, which would block the launch.'],
    ['00:45:11', '00:57:50', 'alice', 'planning', 'The Q1 hiring plan is reduced to two people in sales.', 'validated', true],
  ],
  // Marketing plan kick-off — 28 Oct 2026
  m6: [
    ['00:02:00', '00:15:30', 'sophie', 'marketing', 'Marketing plan 2027: three campaigns, the first one on social media in February.'],
    ['00:15:31', '00:28:10', 'julie', 'marketing', 'Brand guidelines will be refreshed before the first campaign.'],
    ['00:28:11', '00:41:45', 'karim', 'logistics', 'Event stands must be booked six months ahead; a late shipment of stand material cost us last year.'],
    ['00:41:46', '00:58:20', 'nadia', 'planning', 'Recruitment in January: one community manager and one designer.'],
  ],
}

/** Actions de ces réunions (Figma 11) : [n° du bloc, responsable, texte, échéance, état]. */
const actions: Record<string, [block: number, who: Person, text: string, due: string, status?: ActionItem['status']][]> = {
  m3: [[6, 'alice', 'Book the TV slot for January (option)', daysFromToday(21)]],
  m4: [[2, 'marc', 'Prepare the penalty clause wording', '2026-11-10', 'done']],
  m5: [[1, 'marc', 'Update the Q4 forecast in the budget file', daysFromToday(-4)]],
  m6: [[4, 'nadia', 'Share the January recruitment plan with the managers', '2026-10-29', 'done']],
}

const sec = (clock: string) => {
  const [h, m, s] = clock.split(':').map(Number)
  return h! * 3600 + m! * 60 + s!
}

export const hasCorpus = (meetingId: string) => meetingId in corpus

/** Relecture construite à partir du corpus (null si la réunion n'en a pas). */
export function corpusReview(meetingId: string, durationSec: number): ReviewData | null {
  const passages = corpus[meetingId]
  if (!passages) return null

  const blocks: MinuteBlock[] = passages.map(([start, end, who, theme, text, status = 'to_review', decision], i) => ({
    id: `${meetingId}-b${i + 1}`,
    startSec: sec(start),
    endSec: sec(end),
    speakerId: `spk-${who}`,
    theme,
    text,
    comments: 0,
    references: 0,
    status,
    decision,
  }))
  const speakers = [...new Set(passages.map((p) => p[2]))].map((who) => {
    const own = blocks.filter((b) => b.speakerId === `spk-${who}`)
    return {
      id: `spk-${who}`,
      label: people[who].name,
      color: people[who].color,
      participantId: people[who].id,
      talkSec: own.reduce((sum, b) => sum + (b.endSec! - b.startSec), 0),
      interventions: own.length,
    }
  })

  return {
    durationSec,
    speakers,
    lines: blocks.map((b) => ({ id: `${b.id}-l`, atSec: b.startSec + 4, speakerId: b.speakerId, text: b.text })),
    blocks,
    glossary: [],
    references: [],
    comments: [],
    figures: [],
    actions: (actions[meetingId] ?? []).map(([n, who, text, due, status], i) => ({
      id: `${meetingId}-a${i + 1}`,
      blockId: `${meetingId}-b${n}`,
      text,
      ownerId: `spk-${who}`,
      due,
      status,
    })),
  }
}
