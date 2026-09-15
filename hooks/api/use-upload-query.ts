"use client"

import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import useApi from "./use-api"

type ApiQueryKey = readonly unknown[]

type UploadVariables = {
  url: string
  attributes?: FormData
  config?: AxiosRequestConfig
}

type UploadQueryOptions = {
  queryKey?: ApiQueryKey
  listKey?: ApiQueryKey
}

const useUploadQuery = <TResponse = unknown>({
  queryKey,
  listKey,
}: UploadQueryOptions = {}) => {
  const { request } = useApi()
  const queryClient = useQueryClient()
  const invalidationKey = listKey ?? queryKey

  const mutation = useMutation<
    AxiosResponse<TResponse>,
    AxiosError,
    UploadVariables
  >({
    mutationKey: queryKey,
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

export { useUploadQuery }
export type { UploadQueryOptions, UploadVariables }
export default useUploadQuery
