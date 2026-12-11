import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getDashboard, type DashboardFilters } from '../dashboard'

export function useDashboard(filters: DashboardFilters) {
  return useQuery({
    queryKey: ['dashboard', filters],
    queryFn: () => getDashboard(filters),
    // Les anciens graphiques restent affichés pendant le changement de filtre
    placeholderData: keepPreviousData,
  })
}
