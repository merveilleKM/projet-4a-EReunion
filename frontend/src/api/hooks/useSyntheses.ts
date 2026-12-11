import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  generateSynthesis,
  getSynthesis,
  saveSynthesis,
  synthesisKey,
  validateSynthesis,
  type SynthesisData,
  type SynthesisSelection,
} from '../syntheses'

const key = (selection: SynthesisSelection) => ['syntheses', synthesisKey(selection)] as const

export function useSynthesis(selection: SynthesisSelection, enabled = true) {
  return useQuery({
    queryKey: key(selection),
    queryFn: () => getSynthesis(selection),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/** Les trois actions renvoient la synthèse à jour : on remplace directement le cache. */
function useSynthesisMutation<V extends { selection: SynthesisSelection }>(fn: (vars: V) => Promise<SynthesisData>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, { selection }) => queryClient.setQueryData(key(selection), data),
  })
}

export const useGenerateSynthesis = () =>
  useSynthesisMutation(({ selection }: { selection: SynthesisSelection }) => generateSynthesis(selection))
export const useSaveSynthesis = () => useSynthesisMutation(saveSynthesis)
export const useValidateSynthesis = () => useSynthesisMutation(validateSynthesis)
