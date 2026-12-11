import type { LiveAlert, LiveSession, MinuteBlock, Speaker, ThemeKey } from '../types'
import { people } from './participants'

/**
 * Données de démonstration de la réunion en direct (écran 05).
 * Le backend enverra la transcription au fil de l'eau ; ici, un scénario
 * est rejoué ligne par ligne pour simuler ce flux.
 */

/** Voix du scénario. « unknown » n'est pas encore identifiée (SPEAKER_04). */
export type ScriptSpeaker = 'marc' | 'sophie' | 'alice' | 'karim' | 'unknown'

export interface ScriptItem {
  speaker: ScriptSpeaker
  text: string
  /** Si présent : l'IA clôt le bloc en cours et commence à rédiger celui-ci. */
  block?: { theme: ThemeKey; text: string; speaker?: ScriptSpeaker }
  alert?: LiveAlert
}

export const demoScript: ScriptItem[] = [
  {
    speaker: 'marc',
    text: 'The Q4 budget is under control, we are at 92% of the forecast.',
    block: { theme: 'budget', text: 'Q4 budget under control: 92% of the forecast consumed.' },
  },
  {
    speaker: 'alice',
    text: 'Good. Then the main point today is the TV spot for the launch.',
    block: { theme: 'marketing', text: 'Main topic of the meeting: the TV spot for the product launch.' },
  },
  {
    speaker: 'sophie',
    text: 'Marketing needs a bigger envelope: about 130 k€ in total for the campaign.',
    block: {
      theme: 'budget',
      text: 'Marketing asks for about 130 k€ for the TV campaign, against 120 k€ in the validated budget file (+8%).',
    },
    alert: { id: 'a-figure', kind: 'figure', said: '130 k€', file: 'Budget_Q4_2026.xlsx', reference: '120 k€', gap: '+8%' },
  },
  { speaker: 'marc', text: 'The validated budget file says 120 k€, so that is roughly 8% more.' },
  {
    speaker: 'unknown',
    text: 'From the supplier side, the CAPEX for batch 2 is still not confirmed.',
    block: {
      theme: 'logistics',
      speaker: 'karim',
      text: 'Supplier batch 2: CAPEX still not confirmed. Karim will call the supplier this afternoon and report a delivery date on Friday…',
    },
    alert: { id: 'a-capex', kind: 'abbreviation', term: 'CAPEX' },
  },
  { speaker: 'karim', text: 'I can call them this afternoon and come back with a date on Friday.' },
  { speaker: 'alice', text: 'Okay, so we agree to validate the extra 10 k€ if the delivery date is confirmed.' },
  // Suite du scénario : ces lignes arrivent pendant la démonstration
  {
    speaker: 'marc',
    text: 'Agreed. I will update the budget file accordingly.',
    block: {
      theme: 'budget',
      text: 'Extra 10 k€ approved for the TV campaign if the supplier confirms the delivery date. Marc updates the budget file.',
    },
  },
  { speaker: 'sophie', text: 'Then we can brief the agency next Monday.' },
  {
    speaker: 'karim',
    text: 'For January staffing, we still need two people on the stands.',
    block: { theme: 'planning', text: 'January staffing: two extra people are still needed on the stands.' },
  },
  { speaker: 'alice', text: "Let's open the job requests this week." },
  { speaker: 'marc', text: 'That works for me.' },
]

/** Voix du scénario, avant identification (talkSec = 0). */
export function scriptSpeakers(): Speaker[] {
  const known = (key: 'marc' | 'sophie' | 'alice' | 'karim'): Speaker => ({
    id: `spk-${key}`,
    label: people[key].name,
    color: people[key].color,
    participantId: people[key].id,
    talkSec: 0,
  })
  return [
    known('marc'),
    known('sophie'),
    known('alice'),
    known('karim'),
    { id: 'spk-unknown', label: 'SPEAKER_04', color: 'slate', talkSec: 0 },
  ]
}

/** Secondes depuis "hh:mm:ss". */
const s = (clock: string) => {
  const [h, m, sec] = clock.split(':').map(Number)
  return h! * 3600 + m! * 60 + sec!
}

/** Réunion m1 « Weekly steering committee » : 42 min déjà enregistrées, comme dans le Figma. */
export function steeringCommitteeSession(): LiveSession {
  const talk: Record<string, number> = {
    'spk-marc': s('00:12:16'),
    'spk-sophie': s('00:10:09'),
    'spk-alice': s('00:09:18'),
    'spk-karim': s('00:06:20'),
    'spk-unknown': s('00:04:14'),
  }
  const times = ['00:39:58', '00:40:21', '00:40:47', '00:41:15', '00:41:40', '00:41:52', '00:42:14']
  const lines = demoScript.slice(0, 7).map((item, i) => ({
    id: `l${i}`,
    atSec: s(times[i]!),
    speakerId: `spk-${item.speaker}`,
    text: item.text,
  }))

  const block = (b: Partial<MinuteBlock> & Pick<MinuteBlock, 'id' | 'startSec' | 'speakerId' | 'text'>): MinuteBlock => ({
    endSec: null,
    comments: 0,
    references: 0,
    status: 'validated',
    ...b,
  })
  // 5 blocs plus anciens (hors écran dans le Figma) + les 4 visibles = 9 blocs
  const blocks: MinuteBlock[] = [
    block({ id: 'b1', startSec: s('00:01:10'), endSec: s('00:06:40'), speakerId: 'spk-alice', theme: 'planning', text: 'Agenda approved; the launch timeline stays unchanged.' }),
    block({ id: 'b2', startSec: s('00:06:41'), endSec: s('00:15:02'), speakerId: 'spk-marc', theme: 'budget', text: 'Q3 closing: spending 3% below budget, mainly on events.', references: 1 }),
    block({ id: 'b3', startSec: s('00:15:03'), endSec: s('00:24:30'), speakerId: 'spk-sophie', theme: 'marketing', text: 'Social media campaign results: engagement up 18% compared to the last quarter.', comments: 2 }),
    block({ id: 'b4', startSec: s('00:24:31'), endSec: s('00:33:12'), speakerId: 'spk-karim', theme: 'logistics', text: 'Batch 1 delivered on time; batch 2 depends on supplier capacity.' }),
    block({ id: 'b5', startSec: s('00:33:13'), endSec: s('00:39:57'), speakerId: 'spk-marc', theme: 'budget', text: 'Cash forecast for Q4 shared with the finance team.', status: 'to_review' }),
    block({ id: 'b6', startSec: s('00:39:58'), endSec: s('00:40:20'), speakerId: 'spk-marc', theme: 'budget', text: demoScript[0]!.block!.text, comments: 1, references: 1, decision: true }),
    block({ id: 'b7', startSec: s('00:40:21'), endSec: s('00:40:46'), speakerId: 'spk-alice', theme: 'marketing', text: demoScript[1]!.block!.text, status: 'to_review' }),
    block({ id: 'b8', startSec: s('00:40:47'), endSec: s('00:41:39'), speakerId: 'spk-sophie', theme: 'budget', text: demoScript[2]!.block!.text, references: 1, status: 'to_review' }),
    block({ id: 'b9', startSec: s('00:41:40'), speakerId: 'spk-karim', theme: 'logistics', text: demoScript[4]!.block!.text, status: 'live' }),
  ]

  return {
    speakers: scriptSpeakers().map((sp) => ({ ...sp, talkSec: talk[sp.id] ?? 0 })),
    lines,
    blocks,
    alerts: [demoScript[2]!.alert!, demoScript[4]!.alert!],
    scriptCursor: 7,
  }
}
