import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addMeetingParticipant,
  createMeeting,
  deleteMeeting,
  getMeeting,
  listKnownParticipants,
  listMeetings,
  removeMeetingParticipant,
  retryProcessing,
  startRecording,
  stopRecording,
  updateMeeting,
  uploadMeetingVideo,
} from '../meetings'
import type { Meeting } from '../types'

/**
 * Hooks TanStack Query pour les réunions reliés à FastAPI.
 */
export const meetingsKey = ['meetings'] as const
export const meetingKey = (id: string) => ['meetings', id] as const
export const participantsDirectoryKey = ['participants-directory'] as const

export function useMeetings() {
  return useQuery({ queryKey: meetingsKey, queryFn: listMeetings })
}

export function useKnownParticipants() {
  return useQuery({ queryKey: participantsDirectoryKey, queryFn: listKnownParticipants })
}

/** pollWhileProcessing : redemande la réunion toutes les 1,5 s tant que l'IA la traite (écran 06). */
export function useMeeting(id: string, { pollWhileProcessing = false } = {}) {
  return useQuery({
    queryKey: meetingKey(id),
    queryFn: () => getMeeting(id),
    refetchInterval: (query) =>
      pollWhileProcessing && query.state.data?.status === 'finalizing' ? 1500 : false,
  })
}

/** Après une modification : la fiche est mise à jour tout de suite, la liste est redemandée. */
function useMeetingMutation<TInput>(mutationFn: (input: TInput) => Promise<Meeting>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (meeting) => {
      queryClient.setQueryData(meetingKey(meeting.id), meeting)
      void queryClient.invalidateQueries({ queryKey: participantsDirectoryKey })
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

export function useUploadMeetingVideo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: uploadMeetingVideo,
    onSuccess: (meeting) => {
      queryClient.setQueryData(meetingKey(meeting.id), meeting)
      void queryClient.invalidateQueries({ queryKey: ['meetings', meeting.id, 'review'] })
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useAddMeetingParticipant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addMeetingParticipant,
    onSuccess: (_, { meetingId }) => {
      void queryClient.invalidateQueries({ queryKey: meetingKey(meetingId) })
      void queryClient.invalidateQueries({ queryKey: ['meetings', meetingId, 'review'] })
      void queryClient.invalidateQueries({ queryKey: participantsDirectoryKey })
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useRemoveMeetingParticipant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: removeMeetingParticipant,
    onSuccess: (_, { meetingId }) => {
      void queryClient.invalidateQueries({ queryKey: meetingKey(meetingId) })
      void queryClient.invalidateQueries({ queryKey: ['meetings', meetingId, 'review'] })
      void queryClient.invalidateQueries({ queryKey: participantsDirectoryKey })
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useStartRecording() {
  return useMeetingMutation(startRecording)
}

export function useStopRecording() {
  return useMeetingMutation(stopRecording)
}

export function useRetryProcessing() {
  return useMeetingMutation(retryProcessing)
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: participantsDirectoryKey })
      return queryClient.invalidateQueries({ queryKey: meetingsKey })
    },
  })
}
