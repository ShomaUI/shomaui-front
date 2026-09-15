"use client"

import { usePostQuery } from "@/hooks/api/use-post-query"

export function useAuthMutation<TResponse, TInput = Record<string, never>>(
  url: string
) {
  const mutation = usePostQuery<TResponse, TInput>({ gcTime: 0 })
  return {
    ...mutation,
    execute: async (attributes: TInput) => {
      try {
        return (await mutation.mutateAsync({ url, attributes })).data
      } finally {
        mutation.reset()
      }
    },
  }
}
