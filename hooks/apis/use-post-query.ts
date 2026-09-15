"use client"

import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import useApi from "./use-api"

type ApiQueryKey = readonly unknown[]

type MutationVariables<TAttributes> = {
  url: string
  attributes?: TAttributes
  config?: AxiosRequestConfig
}

type PostQueryOptions = {
  queryKey?: ApiQueryKey
  listKey?: ApiQueryKey
  gcTime?: number
}

const usePostQuery = <TResponse = unknown, TAttributes = unknown>({
  queryKey,
  listKey,
  gcTime,
}: PostQueryOptions = {}) => {
  const { request } = useApi()
  const queryClient = useQueryClient()
  const invalidationKey = listKey ?? queryKey

  const mutation = useMutation<
    AxiosResponse<TResponse>,
    AxiosError,
    MutationVariables<TAttributes>
  >({
    mutationKey: queryKey,
    gcTime,
    mutationFn: ({ url, attributes, config }) =>
      request.post<TResponse>(url, attributes, config),
    onSuccess: () => {
      if (invalidationKey?.length) {
        void queryClient.invalidateQueries({ queryKey: invalidationKey })
      }
    },
  })

  return { ...mutation }
}

export { usePostQuery }
export default usePostQuery
