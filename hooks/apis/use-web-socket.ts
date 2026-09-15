"use client"

import * as React from "react"
import { isArray } from "lodash"

type WebSocketStatus =
  "idle" | "connecting" | "open" | "closing" | "closed" | "error"

type WebSocketReconnectOptions = {
  maxAttempts?: number
  delay?: number
  maxDelay?: number
  factor?: number
}

type WebSocketRawPayload = Parameters<WebSocket["send"]>[0]
type WebSocketError = Event | Error
type WebSocketFactory = (
  url: string,
  protocols?: string | string[]
) => WebSocket

type WebSocketOptions<TIncoming = unknown, TOutgoing = TIncoming> = {
  url: string | (() => string)
  protocols?: string | string[]
  autoConnect?: boolean
  reconnect?: boolean | WebSocketReconnectOptions
  shouldReconnect?: (event: CloseEvent) => boolean
  binaryType?: BinaryType
  webSocketFactory?: WebSocketFactory
  serialize?: (payload: TOutgoing) => WebSocketRawPayload
  deserialize?: (event: MessageEvent) => TIncoming
  onOpen?: (event: Event) => void
  onMessage?: (message: TIncoming, event: MessageEvent) => void
  onError?: (error: WebSocketError) => void
  onClose?: (event: CloseEvent) => void
}

type WebSocketResult<TIncoming, TOutgoing> = {
  socket: WebSocket | null
  status: WebSocketStatus
  isConnected: boolean
  lastMessage: TIncoming | null
  lastEvent: MessageEvent | null
  socketError: WebSocketError | null
  reconnectAttempts: number
  connect: () => void
  disconnect: (code?: number, reason?: string) => void
  reconnect: () => void
  send: (payload: TOutgoing) => boolean
  sendRaw: (payload: WebSocketRawPayload) => boolean
}

type ReconnectConfig = {
  enabled: boolean
  maxAttempts: number
  delay: number
  maxDelay: number
  factor: number
}

type SocketHandlers = {
  socket: WebSocket
  onOpen: (event: Event) => void
  onMessage: (event: MessageEvent) => void
  onError: (event: Event) => void
  onClose: (event: CloseEvent) => void
}

const CONNECTING = 0
const OPEN = 1

const defaultReconnect: Required<WebSocketReconnectOptions> = {
  maxAttempts: 5,
  delay: 1000,
  maxDelay: 30_000,
  factor: 2,
}

function getReconnectConfig(
  reconnect: boolean | WebSocketReconnectOptions | undefined
): ReconnectConfig {
  if (reconnect === false) {
    return { ...defaultReconnect, enabled: false }
  }

  return {
    enabled: true,
    maxAttempts:
      typeof reconnect === "object" && reconnect.maxAttempts !== undefined
        ? reconnect.maxAttempts
        : defaultReconnect.maxAttempts,
    delay:
      typeof reconnect === "object" && reconnect.delay !== undefined
        ? reconnect.delay
        : defaultReconnect.delay,
    maxDelay:
      typeof reconnect === "object" && reconnect.maxDelay !== undefined
        ? reconnect.maxDelay
        : defaultReconnect.maxDelay,
    factor:
      typeof reconnect === "object" && reconnect.factor !== undefined
        ? reconnect.factor
        : defaultReconnect.factor,
  }
}

function serializePayload(payload: unknown): WebSocketRawPayload {
  if (typeof payload === "string") {
    return payload
  }

  return JSON.stringify(payload) ?? ""
}

function deserializeMessage<TIncoming>(event: MessageEvent): TIncoming {
  if (typeof event.data !== "string") {
    return event.data as TIncoming
  }

  try {
    return JSON.parse(event.data) as TIncoming
  } catch {
    return event.data as TIncoming
  }
}

function useWebSocket<TIncoming = unknown, TOutgoing = TIncoming>({
  url,
  protocols,
  autoConnect = true,
  reconnect = true,
  shouldReconnect,
  binaryType,
  webSocketFactory,
  serialize,
  deserialize,
  onOpen,
  onMessage,
  onError,
  onClose,
}: WebSocketOptions<TIncoming, TOutgoing>): WebSocketResult<
  TIncoming,
  TOutgoing
> {
  const optionsRef = React.useRef<WebSocketOptions<TIncoming, TOutgoing>>({
    url,
    protocols,
    autoConnect,
    reconnect,
    shouldReconnect,
    binaryType,
    webSocketFactory,
    serialize,
    deserialize,
    onOpen,
    onMessage,
    onError,
    onClose,
  })
  const [socket, setSocket] = React.useState<WebSocket | null>(null)
  const [status, setStatus] = React.useState<WebSocketStatus>("idle")
  const [lastMessage, setLastMessage] = React.useState<TIncoming | null>(null)
  const [lastEvent, setLastEvent] = React.useState<MessageEvent | null>(null)
  const [socketError, setSocketError] = React.useState<WebSocketError | null>(
    null
  )
  const [reconnectAttempts, setReconnectAttempts] = React.useState(0)

  const socketRef = React.useRef<WebSocket | null>(null)
  const handlersRef = React.useRef<SocketHandlers | null>(null)
  const reconnectTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  )
  const reconnectAttemptsRef = React.useRef(0)
  const connectionIdRef = React.useRef(0)
  const manuallyClosedRef = React.useRef(false)
  const connectRef = React.useRef<() => void>(() => undefined)

  React.useEffect(() => {
    optionsRef.current = {
      url,
      protocols,
      autoConnect,
      reconnect,
      shouldReconnect,
      binaryType,
      webSocketFactory,
      serialize,
      deserialize,
      onOpen,
      onMessage,
      onError,
      onClose,
    }
  }, [
    autoConnect,
    binaryType,
    deserialize,
    onClose,
    onError,
    onMessage,
    onOpen,
    protocols,
    reconnect,
    serialize,
    shouldReconnect,
    url,
    webSocketFactory,
  ])

  const clearReconnectTimer = React.useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }, [])

  const detachHandlers = React.useCallback((target: WebSocket) => {
    const handlers = handlersRef.current

    if (!handlers || handlers.socket !== target) {
      return
    }

    target.removeEventListener("open", handlers.onOpen)
    target.removeEventListener("message", handlers.onMessage)
    target.removeEventListener("error", handlers.onError)
    target.removeEventListener("close", handlers.onClose)
    handlersRef.current = null
  }, [])

  const reportError = React.useCallback((error: WebSocketError) => {
    setSocketError(error)
    optionsRef.current.onError?.(error)
  }, [])

  const scheduleReconnect = React.useCallback(() => {
    const reconnectConfig = getReconnectConfig(optionsRef.current.reconnect)

    if (!reconnectConfig.enabled || manuallyClosedRef.current) {
      return
    }

    const nextAttempt = reconnectAttemptsRef.current + 1

    if (nextAttempt > reconnectConfig.maxAttempts) {
      return
    }

    reconnectAttemptsRef.current = nextAttempt
    setReconnectAttempts(nextAttempt)

    const delay = Math.min(
      reconnectConfig.delay *
        reconnectConfig.factor ** Math.max(nextAttempt - 1, 0),
      reconnectConfig.maxDelay
    )

    clearReconnectTimer()
    reconnectTimerRef.current = setTimeout(
      () => {
        reconnectTimerRef.current = null

        if (!manuallyClosedRef.current) {
          connectRef.current()
        }
      },
      Math.max(delay, 0)
    )
  }, [clearReconnectTimer])

  const connect = React.useCallback(() => {
    const currentSocket = socketRef.current

    if (
      currentSocket?.readyState === CONNECTING ||
      currentSocket?.readyState === OPEN
    ) {
      return
    }

    clearReconnectTimer()
    manuallyClosedRef.current = false
    setSocketError(null)
    setStatus("connecting")

    const currentOptions = optionsRef.current
    const resolvedUrl =
      typeof currentOptions.url === "function"
        ? currentOptions.url()
        : currentOptions.url

    if (!currentOptions.webSocketFactory && typeof WebSocket === "undefined") {
      const error = new Error("WebSocket is not available in this environment.")
      setStatus("error")
      reportError(error)
      return
    }

    let nextSocket: WebSocket

    try {
      nextSocket = currentOptions.webSocketFactory
        ? currentOptions.webSocketFactory(resolvedUrl, currentOptions.protocols)
        : new WebSocket(resolvedUrl, currentOptions.protocols)
    } catch (error) {
      const normalizedError =
        error instanceof Error ? error : new Error(String(error))
      setStatus("error")
      reportError(normalizedError)
      return
    }

    const connectionId = connectionIdRef.current + 1
    connectionIdRef.current = connectionId
    socketRef.current = nextSocket
    handlersRef.current = null
    setSocket(nextSocket)

    if (currentOptions.binaryType) {
      nextSocket.binaryType = currentOptions.binaryType
    }

    const isCurrentConnection = () =>
      connectionIdRef.current === connectionId &&
      socketRef.current === nextSocket

    const handlers: SocketHandlers = {
      socket: nextSocket,
      onOpen: (event) => {
        if (!isCurrentConnection()) {
          return
        }

        reconnectAttemptsRef.current = 0
        setReconnectAttempts(0)
        setStatus("open")
        optionsRef.current.onOpen?.(event)
      },
      onMessage: (event) => {
        if (!isCurrentConnection()) {
          return
        }

        let message: TIncoming

        try {
          message = optionsRef.current.deserialize
            ? optionsRef.current.deserialize(event)
            : deserializeMessage<TIncoming>(event)
        } catch (error) {
          const normalizedError =
            error instanceof Error ? error : new Error(String(error))
          reportError(normalizedError)
          return
        }

        setLastMessage(message)
        setLastEvent(event)
        optionsRef.current.onMessage?.(message, event)
      },
      onError: (event) => {
        if (!isCurrentConnection()) {
          return
        }

        setStatus("error")
        reportError(event)
      },
      onClose: (event) => {
        if (!isCurrentConnection()) {
          return
        }

        detachHandlers(nextSocket)
        socketRef.current = null
        setSocket(null)
        setStatus("closed")
        optionsRef.current.onClose?.(event)

        let shouldRetry = !manuallyClosedRef.current

        try {
          shouldRetry =
            shouldRetry && (optionsRef.current.shouldReconnect?.(event) ?? true)
        } catch (error) {
          const normalizedError =
            error instanceof Error ? error : new Error(String(error))
          reportError(normalizedError)
          shouldRetry = false
        }

        if (shouldRetry) {
          scheduleReconnect()
        }
      },
    }

    handlersRef.current = handlers
    nextSocket.addEventListener("open", handlers.onOpen)
    nextSocket.addEventListener("message", handlers.onMessage)
    nextSocket.addEventListener("error", handlers.onError)
    nextSocket.addEventListener("close", handlers.onClose)
  }, [clearReconnectTimer, detachHandlers, reportError, scheduleReconnect])

  const sendRaw = React.useCallback(
    (payload: WebSocketRawPayload) => {
      const currentSocket = socketRef.current

      if (!currentSocket || currentSocket.readyState !== OPEN) {
        return false
      }

      try {
        currentSocket.send(payload)
        return true
      } catch (error) {
        const normalizedError =
          error instanceof Error ? error : new Error(String(error))
        reportError(normalizedError)
        return false
      }
    },
    [reportError]
  )

  const send = React.useCallback(
    (payload: TOutgoing) => {
      let serializedPayload: WebSocketRawPayload

      try {
        serializedPayload = optionsRef.current.serialize
          ? optionsRef.current.serialize(payload)
          : serializePayload(payload)
      } catch (error) {
        const normalizedError =
          error instanceof Error ? error : new Error(String(error))
        reportError(normalizedError)
        return false
      }

      return sendRaw(serializedPayload)
    },
    [reportError, sendRaw]
  )

  React.useEffect(() => {
    connectRef.current = connect

    return () => {
      connectRef.current = () => undefined
    }
  }, [connect])

  const disconnect = React.useCallback(
    (code?: number, reason?: string) => {
      manuallyClosedRef.current = true
      clearReconnectTimer()

      const currentSocket = socketRef.current

      if (!currentSocket) {
        setStatus("closed")
        return
      }

      if (
        currentSocket.readyState === CONNECTING ||
        currentSocket.readyState === OPEN
      ) {
        setStatus("closing")
        currentSocket.close(code, reason)
        return
      }

      detachHandlers(currentSocket)
      socketRef.current = null
      setSocket(null)
      setStatus("closed")
    },
    [clearReconnectTimer, detachHandlers]
  )

  const reconnectNow = React.useCallback(() => {
    clearReconnectTimer()
    manuallyClosedRef.current = true
    reconnectAttemptsRef.current = 0
    setReconnectAttempts(0)

    const currentSocket = socketRef.current

    if (currentSocket) {
      connectionIdRef.current += 1
      detachHandlers(currentSocket)
      socketRef.current = null
      setSocket(null)

      if (
        currentSocket.readyState === CONNECTING ||
        currentSocket.readyState === OPEN
      ) {
        currentSocket.close()
      }
    }

    manuallyClosedRef.current = false
    connect()
  }, [clearReconnectTimer, connect, detachHandlers])

  const protocolsKey = isArray(protocols) ? protocols.join("\u0000") : protocols

  React.useEffect(() => {
    const autoConnectTimer = autoConnect ? setTimeout(() => connect(), 0) : null

    return () => {
      if (autoConnectTimer) {
        clearTimeout(autoConnectTimer)
      }

      clearReconnectTimer()
      manuallyClosedRef.current = true
      connectionIdRef.current += 1

      const currentSocket = socketRef.current

      if (currentSocket) {
        detachHandlers(currentSocket)
        socketRef.current = null
        setSocket(null)

        if (
          currentSocket.readyState === CONNECTING ||
          currentSocket.readyState === OPEN
        ) {
          currentSocket.close()
        }
      }
    }
  }, [
    autoConnect,
    clearReconnectTimer,
    connect,
    detachHandlers,
    protocolsKey,
    url,
  ])

  return {
    socket,
    status,
    isConnected: status === "open",
    lastMessage,
    lastEvent,
    socketError,
    reconnectAttempts,
    connect,
    disconnect,
    reconnect: reconnectNow,
    send,
    sendRaw,
  }
}

export { useWebSocket }
export type {
  WebSocketError,
  WebSocketFactory,
  WebSocketOptions,
  WebSocketRawPayload,
  WebSocketReconnectOptions,
  WebSocketResult,
  WebSocketStatus,
}

export default useWebSocket
