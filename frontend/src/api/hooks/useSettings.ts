import { useMutation, useQueryClient } from '@tanstack/react-query'
import { saveSettings } from '../settings'
import { notificationsKey } from './useNotifications'

/** Après l'enregistrement, la cloche est relue : ses types de notification ont pu changer. */
export function useSaveSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  })
}
