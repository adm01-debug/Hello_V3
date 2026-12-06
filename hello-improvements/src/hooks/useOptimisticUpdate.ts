import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useOptimisticUpdate<T>(queryKey: string[]) {
  const queryClient = useQueryClient()

  return useMutation({
    onMutate: async (newData: T) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(queryKey, newData)
      return { previous }
    },
    onError: (_err, _newData, context) => {
      queryClient.setQueryData(queryKey, context?.previous)
      toast.error('Erro ao atualizar')
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey })
    },
  })
}
