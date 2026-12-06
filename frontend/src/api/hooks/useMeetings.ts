import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createMeeting, deleteMeeting, listMeetings } from '../meetings'

/**
 * Hooks TanStack Query pour les réunions. Les écrans n'appellent jamais l'API
 * directement : ils utilisent ces hooks, qui gèrent cache, chargement et erreurs.
 */
export const meetingsKey = ['meetings'] as const

export function useMeetings() {
  return useQuery({ queryKey: meetingsKey, queryFn: listMeetings })
}

export function useCreateMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createMeeting,
    // La liste est redemandée pour inclure la nouvelle réunion
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meetingsKey }),
  })
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meetingsKey }),
  })
}
