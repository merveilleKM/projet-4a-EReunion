import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getActionsOverview } from '../actions'
import { deleteAction, saveAction } from '../review'
import { reviewKey } from './useReview'

export const actionsKey = ['actions'] as const

export function useActionsOverview() {
  return useQuery({ queryKey: actionsKey, queryFn: getActionsOverview })
}

/** Après un changement : la relecture de la réunion est à jour, la vue d'ensemble est rechargée. */
function useActionMutation<V extends { meetingId: string }>(fn: (vars: V) => ReturnType<typeof saveAction>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (review, { meetingId }) => {
      queryClient.setQueryData(reviewKey(meetingId), review)
      return queryClient.invalidateQueries({ queryKey: actionsKey })
    },
  })
}

export const useSaveAction = () => useActionMutation(saveAction)
export const useDeleteAction = () => useActionMutation(deleteAction)
