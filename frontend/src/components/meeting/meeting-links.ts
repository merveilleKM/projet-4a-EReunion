import type { Meeting } from '@/api/types'

/** Page à ouvrir selon l'état de la réunion (parcours du prototype Figma). */
export function meetingHref(m: Meeting) {
  switch (m.status) {
    case 'scheduled':
      return `/meetings/${m.id}/ready`
    case 'recording':
      return `/meetings/${m.id}/live`
    case 'finalizing':
    case 'failed': // l'écran 06 propose de relancer le traitement
      return `/meetings/${m.id}/finalizing`
    default:
      return `/meetings/${m.id}`
  }
}
