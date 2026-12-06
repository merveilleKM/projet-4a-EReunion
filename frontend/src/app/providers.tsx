import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast'
import { AuthProvider } from './AuthProvider'

/**
 * Regroupe les "fournisseurs" globaux de l'application :
 * - TanStack Query : cache des données (réunions, blocs…) et états de chargement
 * - Auth : utilisateur connecté et son rôle
 * - Toast : messages de confirmation en bas à droite
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  )
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
