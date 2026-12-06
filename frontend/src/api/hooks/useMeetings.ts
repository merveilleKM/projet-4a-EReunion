import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createMeeting, deleteMeeting, getMeeting, listMeetings, startRecording, updateMeeting } from '../meetings'
import type { Meeting } from '../types'

/**
 * Hooks TanStack Query pour les réunions. Les écrans n'appellent jamais l'API
 * directement : ils utilisent ces hooks, qui gèrent cache, chargement et erreurs.
 */
export const meetingsKey = ['meetings'] as const
export const meetingKey = (id: string) => ['meetings', id] as const

export function useMeetings() {
  return useQuery({ queryKey: meetingsKey, queryFn: listMeetings })
}

export function useMeeting(id: string) {
  return useQuery({ queryKey: meetingKey(id), queryFn: () => getMeeting(id) })
}

/** Après une modification : la fiche est mise à jour tout de suite, la liste est redemandée. */
function useMeetingMutation<TInput>(mutationFn: (input: TInput) => Promise<Meeting>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (meeting) => {
      queryClient.setQueryData(meetingKey(meeting.id), meeting)
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useCreateMeeting() {
  return useMeetingMutation(createMeeting)
}

export function useUpdateMeeting() {
  return useMeetingMutation(updateMeeting)
}

export function useStartRecording() {
  return useMeetingMutation(startRecording)
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meetingsKey }),
  })
}
