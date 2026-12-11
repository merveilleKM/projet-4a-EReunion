import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listSearchableMeetings, searchMinutes, type SearchFilters } from '../search'

export function useSearch(filters: SearchFilters) {
  return useQuery({
    queryKey: ['search', filters],
    queryFn: () => searchMinutes(filters),
    enabled: filters.q.trim().length > 0,
    // Les anciens résultats restent affichés pendant la nouvelle recherche
    placeholderData: keepPreviousData,
  })
}

export function useSearchableMeetings() {
  return useQuery({ queryKey: ['search', 'meetings'], queryFn: listSearchableMeetings })
}
