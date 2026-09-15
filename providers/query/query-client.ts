import { QueryClient, type DefaultOptions } from "@tanstack/react-query"

const defaultOptions: DefaultOptions = {
  queries: {
    staleTime: 60_000,
    gcTime: 300_000,
    refetchOnWindowFocus: false,
    retry: 1,
  },
  mutations: {
    retry: false,
  },
}

function createQueryClient() {
  return new QueryClient({ defaultOptions })
}

export { createQueryClient }
