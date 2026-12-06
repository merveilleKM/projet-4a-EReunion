import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteMeeting, listMeetings } from '../meetings'

/**
 * Hooks TanStack Query pour les réunions. Les écrans n'appellent jamais l'API
 * directement : ils utilisent ces hooks, qui gèrent cache, chargement et erreurs.
 */
export const meetingsKey = ['meetings'] as const

export function useMeetings() {
  return useQuery({ queryKey: meetingsKey, queryFn: listMeetings })
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMeeting,
    // Après suppression, on redemande la liste pour l'afficher à jour
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meetingsKey }),
  })
}
