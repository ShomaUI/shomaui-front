import axios, {
  CanceledError,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios"
import { errorBody } from "./errors"
import type { LoginResponse, MeResponse, SessionEvent } from "./types"

type Lock = <T>(work: () => Promise<T>) => Promise<T>
type Options = { baseURL: string; adapter?: AxiosAdapter; lock?: Lock }
const channelName = "talimio-auth-session"
const eventTypes = new Set([
  "signed-in",
  "signed-out",
  "reset",
  "expired",
  "changed",
])

// Native locks coordinate cookies shared by all tabs. The queue also works in tests
// and in browsers without Web Locks; duplicate refresh recovery remains bounded.
function browserLock(): Lock {
  let queue = Promise.resolve()
  return async <T>(work: () => Promise<T>) => {
    if (typeof navigator !== "undefined" && navigator.locks)
      return navigator.locks.request(channelName, work)
    const result = queue.then(work, work)
    queue = result.then(
      () => undefined,
      () => undefined
    )
    return result
  }
}

export function createAuthTransport({
  baseURL,
  adapter,
  lock = browserLock(),
}: Options) {
  const raw = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 15_000,
    adapter,
  })
  let csrfToken: string | undefined
  let revision = 0
  let sessionState: "unknown" | "authenticated" | "guest" = "unknown"
  let channel: BroadcastChannel | undefined
  let connections = 0
  const listeners = new Set<(event: SessionEvent) => void>()

  function announce(event: SessionEvent, broadcast = true) {
    sessionState = event.user
      ? "authenticated"
      : event.user === null
        ? "guest"
        : "unknown"
    revision++
    for (const listener of listeners) listener(event)
    // No user data or credentials need to cross the channel.
    if (broadcast) channel?.postMessage({ type: event.type })
  }

  async function csrf(force = false) {
    if (!csrfToken || force) {
      const { data } = await raw.get<{ csrfToken: string }>("/auth/csrf-token")
      csrfToken = data.csrfToken
    }
    return csrfToken
  }

  async function dispatch(
    config: InternalAxiosRequestConfig,
    modifying: boolean
  ) {
    if (modifying) config.headers.set("X-CSRF-Token", await csrf())
    // Axios already serialized the request before entering our adapter.
    const options = {
      ...config,
      adapter: raw.defaults.adapter,
      transformRequest: [],
    }
    try {
      return await raw.request(options)
    } catch (error) {
      if (!modifying || errorBody(error)?.code !== "CSRF_INVALID") throw error
      config.headers.set("X-CSRF-Token", await csrf(true))
      return raw.request(options)
    }
  }

  async function refresh() {
    try {
      // A tab ahead of us in the lock queue may already have refreshed.
      await raw.get("/auth/me")
      return
    } catch (error) {
      if (errorBody(error)?.code !== "UNAUTHORIZED") throw error
    }
    try {
      let token = await csrf()
      try {
        await raw.post(
          "/auth/refresh",
          {},
          { headers: { "X-CSRF-Token": token } }
        )
      } catch (error) {
        if (errorBody(error)?.code !== "CSRF_INVALID") throw error
        token = await csrf(true)
        await raw.post(
          "/auth/refresh",
          {},
          { headers: { "X-CSRF-Token": token } }
        )
      }
    } catch (error) {
      if (errorBody(error)?.code === "REFRESH_ALREADY_ROTATED") {
        // Never rotate the same token again after a 409. Wait for the winner's
        // cookies, and keep a temporary error if they don't arrive in time.
        for (let attempt = 0; attempt < 20; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 250))
          try {
            await raw.get("/auth/me")
            return
          } catch (checkError) {
            if (errorBody(checkError)?.code !== "UNAUTHORIZED") throw checkError
          }
        }
      } else if (errorBody(error)?.code === "UNAUTHORIZED") {
        csrfToken = undefined
        if (sessionState === "authenticated")
          announce({ type: "expired", user: null })
        else sessionState = "guest"
      }
      throw error
    }
  }

  const request = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 15_000,
    adapter: async (config) => {
      const path = new URL(raw.getUri(config), "http://local.invalid").pathname
      const modifying = !["get", "head", "options"].includes(
        config.method ?? "get"
      )
      const authWrite = modifying && path.includes("/auth/")
      const startedAt = revision
      const checkCurrent = () => {
        if (startedAt !== revision || config.signal?.aborted)
          throw new CanceledError(
            "The session changed while this request was pending."
          )
      }
      const perform = async () => {
        checkCurrent()
        let response
        try {
          response = await dispatch(config, modifying)
        } catch (error) {
          checkCurrent()
          // Public authentication failures must never trigger refresh/replay.
          if (authWrite || errorBody(error)?.code !== "UNAUTHORIZED")
            throw error
          if (modifying) await refresh()
          else await lock(refresh)
          checkCurrent()
          response = await dispatch(config, modifying)
        }
        checkCurrent()
        if (path.endsWith("/auth/me")) sessionState = "authenticated"
        if (path.endsWith("/auth/sign-in") || path.endsWith("/auth/verify")) {
          const data = response.data as LoginResponse
          csrfToken = data.csrfToken
          announce({ type: "signed-in", user: data.user })
        } else if (
          path.endsWith("/auth/sign-out") ||
          path.endsWith("/auth/reset-password")
        ) {
          csrfToken = undefined
          announce({
            type: path.endsWith("sign-out") ? "signed-out" : "reset",
            user: null,
          })
          // A failed CSRF fetch must not turn a completed logout/reset into failure.
          // The next modifying request also lazily obtains a token if this fails.
          await csrf(true).catch(() => undefined)
        }
        return response
      }
      // Every write includes CSRF acquisition in the cookie lock. Protected reads
      // enter the lock only for recovery, so there is no nested-lock deadlock.
      return modifying ? lock(perform) : perform()
    },
  })

  return {
    request,
    async currentUser(signal?: AbortSignal) {
      try {
        return (await request.get<MeResponse>("/auth/me", { signal })).data.user
      } catch (error) {
        if (errorBody(error)?.code === "UNAUTHORIZED") return null
        throw error
      }
    },
    subscribe(listener: (event: SessionEvent) => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    connect() {
      connections++
      if (
        !channel &&
        typeof window !== "undefined" &&
        typeof BroadcastChannel !== "undefined"
      ) {
        channel = new BroadcastChannel(channelName)
        channel.onmessage = ({ data }: MessageEvent<{ type?: string }>) => {
          if (!data || !eventTypes.has(data.type ?? "")) return
          csrfToken = undefined
          const guest = ["signed-out", "reset", "expired"].includes(data.type!)
          announce(
            {
              type: guest ? (data.type as SessionEvent["type"]) : "changed",
              ...(guest && { user: null }),
            },
            false
          )
        }
      }
      return () => {
        if (--connections === 0) {
          channel?.close()
          channel = undefined
        }
      }
    },
  }
}
