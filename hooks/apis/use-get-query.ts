"use client"

import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios"
import { useQuery, type UseQueryOptions } from "@tanstack/react-query"
import useApi from "./use-api"

type ApiQueryKey = readonly unknown[]

type GetQueryOptions<TResponse> = Omit<
  UseQueryOptions<
    AxiosResponse<TResponse>,
    AxiosError,
    AxiosResponse<TResponse>,
    ApiQueryKey
  >,
  "enabled" | "queryFn" | "queryKey"
> & {
  enabled?: boolean
  queryKey?: ApiQueryKey
}

type GetQueryArguments<TResponse> = {
  url: string
  params?: AxiosRequestConfig["params"]
  config?: AxiosRequestConfig
  enabled?: boolean
  queryKey?: ApiQueryKey
  queryProps?: GetQueryOptions<TResponse>
}

const useGetQuery = <TResponse = unknown>({
  url,
  params,
  config,
  enabled: enabledArgument,
  queryKey: queryKeyArgument,
  queryProps,
}: GetQueryArguments<TResponse>) => {
  const { request } = useApi()
  const {
    enabled: enabledFromProps = true,
    queryKey: queryKeyFromProps = [url],
    ...queryOptions
  } = queryProps ?? {}
  const enabled = enabledArgument ?? enabledFromProps
  const queryKey = queryKeyArgument ?? queryKeyFromProps

  const query = useQuery<
    AxiosResponse<TResponse>,
    AxiosError,
    AxiosResponse<TResponse>,
    ApiQueryKey
  >({
    queryKey,
    queryFn: () => request.get<TResponse>(url, { params, ...config }),
    ...queryOptions,
    enabled,
  })

  return { ...query }
}

export { useGetQuery }
export default useGetQuery
