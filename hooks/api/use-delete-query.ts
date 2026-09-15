"use client"

import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import useApi from "./use-api"

type ApiQueryKey = readonly unknown[]

type DeleteVariables = {
  url: string
  attributes?: AxiosRequestConfig
}

type DeleteQueryOptions = {
  queryKey?: ApiQueryKey
  listKey?: ApiQueryKey
}

const useDeleteQuery = <TResponse = unknown>({
  queryKey,
  listKey,
}: DeleteQueryOptions = {}) => {
  const { request } = useApi()

  const queryClient = useQueryClient()
  const invalidationKey = listKey ?? queryKey

  const mutation = useMutation<
    AxiosResponse<TResponse>,
    AxiosError,
    DeleteVariables
  >({
    mutationKey: queryKey,
    mutationFn: ({ url, attributes }) =>
      request.delete<TResponse>(url, attributes),
    onSuccess: () => {
      if (invalidationKey?.length) {
        void queryClient.invalidateQueries({ queryKey: invalidationKey })
      }
    },
  })

  return { ...mutation }
}

export { useDeleteQuery }
export default useDeleteQuery
