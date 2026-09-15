"use client"

import type { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios"
import {
  useInfiniteQuery as useTanStackInfiniteQuery,
  type InfiniteData,
  type QueryFunctionContext,
  type QueryKey,
  type UseInfiniteQueryOptions,
} from "@tanstack/react-query"

import useApi from "./use-api"

type InfiniteQueryOptions<
  TResponse,
  TPageParam,
  TQueryKey extends QueryKey,
  TError,
> = {
  url: string
  queryKey: TQueryKey
  initialPageParam: TPageParam
  params?: AxiosRequestConfig["params"]
  config?: AxiosRequestConfig
  buildParams?: (
    pageParam: TPageParam
  ) => AxiosRequestConfig["params"] | undefined
  queryProps: Omit<
    UseInfiniteQueryOptions<
      AxiosResponse<TResponse>,
      TError,
      InfiniteData<AxiosResponse<TResponse>, TPageParam>,
      TQueryKey,
      TPageParam
    >,
    "queryKey" | "queryFn" | "initialPageParam"
  >
}

const useInfiniteQuery = <
  TResponse = unknown,
  TPageParam = number,
  TQueryKey extends QueryKey = QueryKey,
  TError = AxiosError,
>({
  url,
  queryKey,
  initialPageParam,
  params,
  config,
  buildParams,
  queryProps,
}: InfiniteQueryOptions<TResponse, TPageParam, TQueryKey, TError>) => {
  const { request } = useApi()

  const query = useTanStackInfiniteQuery<
    AxiosResponse<TResponse>,
    TError,
    InfiniteData<AxiosResponse<TResponse>, TPageParam>,
    TQueryKey,
    TPageParam
  >({
    ...queryProps,
    queryKey,
    queryFn: ({
      pageParam,
      signal,
    }: QueryFunctionContext<TQueryKey, TPageParam>) => {
      const pageParams = buildParams?.(pageParam as TPageParam)
      const requestParams =
        pageParams === undefined
          ? (config?.params ?? params)
          : {
              ...config?.params,
              ...params,
              ...pageParams,
            }

      return request.get<TResponse>(url, {
        ...config,
        params: requestParams,
        signal,
      })
    },
    initialPageParam,
  })

  return { ...query }
}

export { useInfiniteQuery }
export type { InfiniteQueryOptions }
export default useInfiniteQuery
