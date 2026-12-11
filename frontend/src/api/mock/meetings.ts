import type { Meeting } from '../types'
import { people as p } from './participants'

/**
 * 24 réunions fictives. Les 7 premières reprennent exactement le Figma (écran 02).
 * La réunion « en cours d'enregistrement » a démarré il y a 42 min 17 s :
 * son chronomètre avance donc en temps réel à l'écran.
 */
const liveStartedAt = new Date(Date.now() - (42 * 60 + 17) * 1000).toISOString()

export const mockMeetings: Meeting[] = [
  {
    id: 'm1', title: 'Weekly steering committee', agendaCount: 4, startsAt: liveStartedAt,
    durationSec: null, participants: [p.alice, p.marc, p.sophie, p.karim, p.olivier],
    source: 'live', status: 'recording', blocksDrafted: 9, startedBy: 'Olivier Mogonel',
    agenda: ['Q4 budget follow-up', 'Launch campaign — TV spot', 'Supplier delays (batch 2)', 'Staffing for January'],
    documents: [
      { name: 'Budget_Q4_2026.xlsx', size: 84 * 1024 },
      { name: 'Launch_plan_v3.pdf', size: 1.2 * 1024 * 1024 },
    ],
    capture: {
      audioSource: 'room', spokenLanguage: 'fr', minutesLanguage: 'en', aiDraft: true,
      checkFigures: true, detectAbbreviations: true, liveSubtitles: true,
    },
  },
  {
    id: 'm2', title: 'Sprint review #4', agendaCount: 3, startsAt: '2026-11-14T14:00:00',
    durationSec: null, participants: [p.alice, p.olivier, p.karim], source: 'live', status: 'scheduled',
    // Contenu repris de l'écran 04 « Ready to record »
    agenda: ['Q4 budget follow-up', 'Launch campaign — TV spot', 'Supplier delays (batch 2)'],
    documents: [
      { name: 'Budget_Q4_2026.xlsx', size: 84 * 1024 },
      { name: 'Launch_plan_v3.pdf', size: 1.2 * 1024 * 1024 },
    ],
    capture: { audioSource: 'room', spokenLanguage: 'fr', minutesLanguage: 'fr', aiDraft: true },
  },
  {
    id: 'm3', title: 'Product launch review', agendaCount: 5, startsAt: '2026-11-10T09:30:00',
    durationSec: 5400, participants: [p.alice, p.marc, p.sophie, p.julie], source: 'live',
    status: 'to_review', blocksToReview: 6,
  },
  {
    id: 'm4', title: 'Supplier negotiation — batch 2', agendaCount: 2, startsAt: '2026-11-06T16:00:00',
    durationSec: 2700, participants: [p.marc, p.karim], source: 'live', status: 'finalizing', progress: 64,
    blocksDrafted: 11, blocksToReview: 5,
  },
  {
    id: 'm5', title: 'Q4 budget arbitration', agendaCount: 3, startsAt: '2026-11-05T11:00:00',
    durationSec: 3480, participants: [p.alice, p.marc, p.olivier], source: 'live', status: 'validated',
  },
  {
    id: 'm6', title: 'Marketing plan kick-off', agendaCount: 6, startsAt: '2026-10-28T14:30:00',
    durationSec: 3900, participants: [p.sophie, p.alice, p.karim, p.julie, p.thomas, p.nadia],
    source: 'import', status: 'validated',
  },
  {
    id: 'm7', title: 'Client workshop — Lyon', agendaCount: 4, startsAt: '2026-10-21T10:00:00',
    durationSec: 7800, participants: [p.karim, p.sophie, p.alice, p.marc, p.julie, p.thomas, p.lucas],
    source: 'import', status: 'failed',
  },
  // Réunions plus anciennes (pages 2 à 4)
  { id: 'm8', title: 'HR policy update', agendaCount: 3, startsAt: '2026-10-17T09:00:00', durationSec: 2400, participants: [p.nadia, p.olivier], source: 'live', status: 'validated' },
  { id: 'm9', title: 'Security audit debrief', agendaCount: 5, startsAt: '2026-10-14T15:00:00', durationSec: 4200, participants: [p.thomas, p.karim, p.lucas], source: 'import', status: 'validated' },
  { id: 'm10', title: 'Sprint review #3', agendaCount: 3, startsAt: '2026-10-10T14:00:00', durationSec: 3300, participants: [p.alice, p.olivier, p.karim], source: 'live', status: 'to_review', blocksToReview: 3 },
  { id: 'm11', title: 'Partnership call — Nordis', agendaCount: 2, startsAt: '2026-10-07T11:30:00', durationSec: 1800, participants: [p.marc, p.sophie], source: 'live', status: 'validated' },
  { id: 'm12', title: 'Weekly steering committee', agendaCount: 4, startsAt: '2026-10-05T10:00:00', durationSec: 3600, participants: [p.alice, p.marc, p.sophie, p.karim, p.olivier], source: 'live', status: 'validated' },
  { id: 'm13', title: 'Data platform roadmap', agendaCount: 6, startsAt: '2026-09-29T13:00:00', durationSec: 5100, participants: [p.thomas, p.lucas, p.nadia, p.karim], source: 'import', status: 'validated' },
  { id: 'm14', title: 'Customer support review', agendaCount: 3, startsAt: '2026-09-24T09:30:00', durationSec: 2100, participants: [p.julie, p.sophie], source: 'live', status: 'validated' },
  { id: 'm15', title: 'Sprint review #2', agendaCount: 3, startsAt: '2026-09-12T14:00:00', durationSec: 3000, participants: [p.alice, p.olivier, p.karim], source: 'live', status: 'validated' },
  { id: 'm16', title: 'Board preparation', agendaCount: 5, startsAt: '2026-09-03T08:30:00', durationSec: 4500, participants: [p.olivier, p.marc, p.nadia], source: 'live', status: 'validated' },
  { id: 'm17', title: 'Recruitment committee', agendaCount: 4, startsAt: '2026-08-27T16:00:00', durationSec: 2700, participants: [p.nadia, p.julie, p.lucas], source: 'import', status: 'failed' },
  { id: 'm18', title: 'Sprint review #1', agendaCount: 3, startsAt: '2026-08-21T14:00:00', durationSec: 2900, participants: [p.alice, p.olivier, p.karim], source: 'live', status: 'validated' },
  { id: 'm19', title: 'Summer offsite planning', agendaCount: 4, startsAt: '2026-07-09T10:00:00', durationSec: 3600, participants: [p.sophie, p.julie, p.thomas, p.marc, p.alice], source: 'live', status: 'validated' },
  { id: 'm20', title: 'Q3 budget arbitration', agendaCount: 3, startsAt: '2026-07-02T11:00:00', durationSec: 3240, participants: [p.alice, p.marc, p.olivier], source: 'live', status: 'validated' },
  { id: 'm21', title: 'Client workshop — Paris', agendaCount: 4, startsAt: '2026-06-18T10:00:00', durationSec: 6900, participants: [p.karim, p.sophie, p.lucas], source: 'import', status: 'validated' },
  { id: 'm22', title: 'IT infrastructure review', agendaCount: 5, startsAt: '2026-06-11T14:30:00', durationSec: 4000, participants: [p.thomas, p.lucas], source: 'live', status: 'validated' },
  { id: 'm23', title: 'Legal compliance check', agendaCount: 2, startsAt: '2026-05-28T09:00:00', durationSec: 1500, participants: [p.nadia, p.olivier], source: 'import', status: 'validated' },
  { id: 'm24', title: 'Annual kick-off', agendaCount: 6, startsAt: '2026-01-15T09:00:00', durationSec: 8100, participants: [p.alice, p.marc, p.sophie, p.karim, p.olivier, p.julie, p.thomas, p.nadia, p.lucas], source: 'live', status: 'validated' },
]
