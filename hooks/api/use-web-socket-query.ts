"use client"

import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryFunction,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query"

import {
  useWebSocket,
  type WebSocketOptions,
  type WebSocketResult,
  type WebSocketStatus,
} from "./use-web-socket"

type WebSocketQueryMode = "cache" | "invalidate"

type WebSocketQueryOptions<
  TData,
  TMessage = TData,
  TOutgoing = TMessage,
  TQueryKey extends QueryKey = QueryKey,
  TError = Error,
> = {
  url: string | (() => string)
  queryKey: TQueryKey
  mode?: WebSocketQueryMode
  queryFn?: QueryFunction<TData, TQueryKey>
  updateQueryData?: (previous: TData | undefined, message: TMessage) => TData
  messageFilter?: (message: TMessage) => boolean
  queryOptions?: Omit<
    UseQueryOptions<TData, TError, TData, TQueryKey>,
    "queryKey" | "queryFn"
  >
  socketOptions?: Omit<WebSocketOptions<TMessage, TOutgoing>, "url">
}

type WebSocketQueryResult<TData, TMessage, TOutgoing, TError> = UseQueryResult<
  TData,
  TError
> &
  Omit<WebSocketResult<TMessage, TOutgoing>, "status"> & {
    socketStatus: WebSocketStatus
  }

function useWebSocketQuery<
  TData,
  TMessage = TData,
  TOutgoing = TMessage,
  TQueryKey extends QueryKey = QueryKey,
  TError = Error,
>({
  url,
  queryKey,
  mode = "cache",
  queryFn,
  updateQueryData,
  messageFilter,
  queryOptions,
  socketOptions,
}: WebSocketQueryOptions<
  TData,
  TMessage,
  TOutgoing,
  TQueryKey,
  TError
>): WebSocketQueryResult<TData, TMessage, TOutgoing, TError> {
  const queryClient = useQueryClient()
  const queryResult = useQuery<TData, TError, TData, TQueryKey>({
    ...queryOptions,
    queryKey,
    queryFn: queryFn ?? skipToken,
    enabled: queryFn ? (queryOptions?.enabled ?? true) : false,
  })

  const socket = useWebSocket<TMessage, TOutgoing>({
    ...socketOptions,
    url,
    onMessage: (message, event) => {
      let shouldHandle = true

      try {
        shouldHandle = messageFilter?.(message) ?? true
      } catch (error) {
        const normalizedError =
          error instanceof Error ? error : new Error(String(error))
        socketOptions?.onError?.(normalizedError)
        shouldHandle = false
      }

      if (shouldHandle) {
        if (mode === "invalidate") {
          void queryClient.invalidateQueries({ queryKey })
        } else {
          queryClient.setQueryData<TData>(queryKey, (previous) =>
            updateQueryData
              ? updateQueryData(previous, message)
              : (message as unknown as TData)
          )
        }
      }

      socketOptions?.onMessage?.(message, event)
    },
  })

  return {
    ...queryResult,
    socket: socket.socket,
    socketStatus: socket.status,
    isConnected: socket.isConnected,
    lastMessage: socket.lastMessage,
    lastEvent: socket.lastEvent,
    socketError: socket.socketError,
    reconnectAttempts: socket.reconnectAttempts,
    connect: socket.connect,
    disconnect: socket.disconnect,
    reconnect: socket.reconnect,
    send: socket.send,
    sendRaw: socket.sendRaw,
  }
}

export { useWebSocketQuery }
export type { WebSocketQueryMode, WebSocketQueryOptions, WebSocketQueryResult }

export default useWebSocketQuery
