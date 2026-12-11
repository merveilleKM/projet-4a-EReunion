import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteTerm, listGlossary, listGlossaryUsage, saveTerm } from '../glossary'

const glossaryKey = ['glossary'] as const

/** Termes et définitions, pour les infobulles dans les blocs. */
export function useGlossary() {
  return useQuery({ queryKey: [...glossaryKey, 'terms'], queryFn: listGlossary })
}

/** Termes + usages (écran 14). Recompté à chaque visite : les comptes rendus ont pu changer. */
export function useGlossaryUsage() {
  return useQuery({ queryKey: [...glossaryKey, 'usage'], queryFn: listGlossaryUsage, staleTime: 0 })
}

/** Après un changement : le glossaire et les comptes rendus déjà chargés (onglet Glossaire) sont relus. */
function useGlossaryMutation<V, R>(fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: glossaryKey }),
        queryClient.invalidateQueries({ predicate: ({ queryKey: k }) => k[0] === 'meetings' && k[2] === 'review' }),
      ]),
  })
}

export const useSaveTerm = () => useGlossaryMutation(saveTerm)
export const useDeleteTerm = () => useGlossaryMutation(deleteTerm)
