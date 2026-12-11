import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelInvite, inviteUser, listUsers, resendInvite, setUserStatus, updateUser } from '../users'

export const usersKey = ['users'] as const

export function useUsers() {
  return useQuery({ queryKey: usersKey, queryFn: listUsers })
}

/** Après chaque changement, la liste est rechargée. */
function useUsersMutation<V, R>(fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  })
}

export const useInviteUser = () => useUsersMutation(inviteUser)
export const useUpdateUser = () => useUsersMutation(updateUser)
export const useSetUserStatus = () => useUsersMutation(setUserStatus)
export const useResendInvite = () => useUsersMutation(resendInvite)
export const useCancelInvite = () => useUsersMutation(cancelInvite)
