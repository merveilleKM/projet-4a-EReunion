import { useQuery } from '@tanstack/react-query'
import { getLiveSession } from '../live'

/** État initial de la capture en direct ; la suite arrive par le flux simulé (pages/meetings/live). */
export function useLiveSession(meetingId: string) {
  return useQuery({
    queryKey: ['meetings', meetingId, 'live'],
    queryFn: () => getLiveSession(meetingId),
    // Le flux est géré localement par l'écran : pas de rechargement automatique
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}
