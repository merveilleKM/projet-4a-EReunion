import { useOutletContext } from 'react-router-dom'
import type { Meeting, ReviewData } from '@/api/types'

/**
 * Ce que l'écran 07 transmet à ses routes enfants (08 tiroir du bloc, 16 attribution) :
 * la réunion, sa relecture et la position du lecteur.
 */
export interface ReviewOutletContext {
  meeting: Meeting
  review: ReviewData
  playbackTime: number
  seek: (sec: number) => void
}

export const useReviewOutlet = () => useOutletContext<ReviewOutletContext>()
