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

type PatchQueryOptions = {
  queryKey?: ApiQueryKey
  listKey?: ApiQueryKey
}

const usePatchQuery = <TResponse = unknown, TAttributes = unknown>({
  queryKey,
  listKey,
}: PatchQueryOptions = {}) => {
  const { request } = useApi()
  const queryClient = useQueryClient()
  const invalidationKey = listKey ?? queryKey

  const mutation = useMutation<
    AxiosResponse<TResponse>,
    AxiosError,
    MutationVariables<TAttributes>
  >({
    mutationKey: queryKey,
    mutationFn: ({ url, attributes, config }) =>
      request.patch<TResponse>(url, attributes, config),
    onSuccess: () => {
      if (invalidationKey?.length) {
        void queryClient.invalidateQueries({ queryKey: invalidationKey })
      }
    },
  })

  return { ...mutation }
}

export { usePatchQuery }
export default usePatchQuery
