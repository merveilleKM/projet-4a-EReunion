import { useQuery } from '@tanstack/react-query'
import { listNotifications } from '../notifications'
import type { User } from '../types'

export const notificationsKey = ['notifications'] as const

/** `page` fait partie de la clé : la cloche est relue à chaque changement d'écran, puis chaque minute. */
export function useNotifications(user: User, page: string) {
  return useQuery({
    queryKey: [...notificationsKey, user.id, page],
    queryFn: () => listNotifications(user),
    placeholderData: (previous) => previous,
    staleTime: 0,
    refetchInterval: 60_000,
  })
}
