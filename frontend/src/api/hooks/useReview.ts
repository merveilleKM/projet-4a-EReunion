import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { assignSpeaker, deleteBlock, getReview, saveBlock, validateMeeting } from '../review'
import { meetingKey, meetingsKey } from './useMeetings'

export const reviewKey = (id: string) => ['meetings', id, 'review'] as const

export function useReview(meetingId: string, enabled = true) {
  return useQuery({ queryKey: reviewKey(meetingId), queryFn: () => getReview(meetingId), enabled })
}

export function useValidateMeeting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: validateMeeting,
    onSuccess: ({ meeting, review }) => {
      queryClient.setQueryData(meetingKey(meeting.id), meeting)
      queryClient.setQueryData(reviewKey(meeting.id), review)
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useSaveBlock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveBlock,
    onSuccess: (review, { meetingId }) => {
      queryClient.setQueryData(reviewKey(meetingId), review)
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useDeleteBlock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteBlock,
    onSuccess: (review, { meetingId }) => {
      queryClient.setQueryData(reviewKey(meetingId), review)
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}

export function useAssignSpeaker() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: assignSpeaker,
    onSuccess: ({ review, meeting }) => {
      queryClient.setQueryData(reviewKey(meeting.id), review)
      queryClient.setQueryData(meetingKey(meeting.id), meeting)
      return queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    },
  })
}
