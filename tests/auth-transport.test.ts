import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios"
import { createAuthTransport } from "@/lib/auth/transport"
import type { SessionEvent } from "@/lib/auth/types"

const user = {
  id: "user-one",
  phone: "+998901234567",
  phoneVerifiedAt: "2026-01-01",
  createdAt: "2026-01-01",
}
const baseURL = "http://localhost:3002/api"
function reply(
  config: InternalAxiosRequestConfig,
  data: unknown,
  status = 200
) {
  const response = {
    config,
    data,
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
  }
  if (status >= 400)
    throw new AxiosError(
      "Request failed",
      "ERR_BAD_RESPONSE",
      config,
      undefined,
      response
    )
  return response
}
const deny = (
  config: InternalAxiosRequestConfig,
  code = "UNAUTHORIZED",
  status = 401
) => reply(config, { code, statusCode: status, message: code }, status)
function queueLock() {
  let queue = Promise.resolve()
  return <T>(work: () => Promise<T>) => {
    const result = queue.then(work, work)
    queue = result.then(
      () => undefined,
      () => undefined
    )
    return result
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("cookie authentication transport", () => {
  it("does not announce repeated guest checks or cancel unrelated reads", async () => {
    const events: SessionEvent[] = []
    let release: (() => void) | undefined
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      if (config.url === "/courses") {
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return reply(config, ["public course"])
      }
      return deny(config)
    }
    const client = createAuthTransport({ baseURL, adapter })
    client.subscribe((event) => events.push(event))
    const courses = client.request.get("/courses")
    expect(await client.currentUser()).toBeNull()
    expect(await client.currentUser()).toBeNull()
    release!()
    expect((await courses).data).toEqual(["public course"])
    expect(events).toEqual([])
  })

  it("announces expiry once after observing an authenticated session", async () => {
    const events: SessionEvent[] = []
    let active = true
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      return active ? reply(config, { user }) : deny(config)
    }
    const client = createAuthTransport({ baseURL, adapter })
    client.subscribe((event) => events.push(event))
    expect(await client.currentUser()).toEqual(user)
    active = false
    expect(await client.currentUser()).toBeNull()
    expect(await client.currentUser()).toBeNull()
    expect(events).toEqual([{ type: "expired", user: null }])
  })

  it("gets CSRF and retries CSRF_INVALID only once", async () => {
    let csrf = 0,
      posts = 0
    const tokens: unknown[] = []
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: `csrf-${++csrf}` })
      tokens.push(config.headers.get("X-CSRF-Token"))
      posts++
      if (posts === 1) return deny(config, "CSRF_INVALID", 403)
      return reply(config, { accepted: true })
    }
    const { request } = createAuthTransport({ baseURL, adapter })
    expect((await request.post("/auth/sign-up", {})).data).toEqual({
      accepted: true,
    })
    expect(tokens).toEqual(["csrf-1", "csrf-2"])
    expect(csrf).toBe(2)
  })

  it("does not replay wrong credentials, network failures, or a second CSRF failure", async () => {
    for (const failure of ["INVALID_CREDENTIALS", "CSRF_INVALID", "NETWORK"]) {
      let posts = 0,
        refreshes = 0
      const adapter: AxiosAdapter = async (config) => {
        if (config.url === "/auth/csrf-token")
          return reply(config, { csrfToken: "csrf" })
        if (config.url === "/auth/refresh") refreshes++
        posts++
        if (failure === "NETWORK")
          throw new AxiosError("Offline", "ERR_NETWORK", config)
        return deny(config, failure, failure === "CSRF_INVALID" ? 403 : 401)
      }
      await expect(
        createAuthTransport({ baseURL, adapter }).request.post(
          "/auth/sign-in",
          {}
        )
      ).rejects.toBeInstanceOf(AxiosError)
      expect(posts).toBe(failure === "CSRF_INVALID" ? 2 : 1)
      expect(refreshes).toBe(0)
    }
  })

  it("coordinates concurrent recovery across separate tab clients", async () => {
    let active = false,
      refreshes = 0
    const lock = queueLock()
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      if (config.url === "/auth/refresh") {
        refreshes++
        active = true
        return reply(config, { success: true })
      }
      return active ? reply(config, { user }) : deny(config)
    }
    const first = createAuthTransport({ baseURL, adapter, lock })
    const second = createAuthTransport({ baseURL, adapter, lock })
    expect(
      await Promise.all([
        first.currentUser(),
        second.currentUser(),
        first.currentUser(),
      ])
    ).toEqual([user, user, user])
    expect(refreshes).toBe(1)
  })

  it("recovers a protected write without deadlocking the session lock", async () => {
    let active = false
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      if (config.url === "/auth/refresh") {
        active = true
        return reply(config, { success: true })
      }
      return active ? reply(config, { success: true }) : deny(config)
    }
    const client = createAuthTransport({ baseURL, adapter })
    expect((await client.request.post("/account/action", {})).data).toEqual({
      success: true,
    })
  })

  it("adopts login CSRF and reports logout only after a successful response", async () => {
    const events: SessionEvent[] = []
    let failLogout = true,
      csrf = 0
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: `csrf-${++csrf}` })
      if (config.url === "/auth/sign-in")
        return reply(config, { user, csrfToken: "rotated" })
      if (config.url === "/auth/sign-out") {
        expect(config.headers.get("X-CSRF-Token")).toBe("rotated")
        if (failLogout) throw new AxiosError("Offline", "ERR_NETWORK", config)
        return reply(config, undefined, 204)
      }
      return reply(config, {})
    }
    const client = createAuthTransport({ baseURL, adapter })
    client.subscribe((event) => events.push(event))
    await client.request.post("/auth/sign-in", {})
    await expect(
      client.request.post("/auth/sign-out", {})
    ).rejects.toBeInstanceOf(AxiosError)
    expect(events.map((e) => e.type)).toEqual(["signed-in"])
    failLogout = false
    await client.request.post("/auth/sign-out", {})
    expect(events.map((e) => e.type)).toEqual(["signed-in", "signed-out"])
    expect(csrf).toBe(2)
  })

  it("does not call logout on a refresh conflict or backend outage", async () => {
    vi.useFakeTimers()
    let calls = 0
    const events: SessionEvent[] = []
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      if (config.url === "/auth/refresh") {
        calls++
        return deny(config, "REFRESH_ALREADY_ROTATED", 409)
      }
      return deny(config)
    }
    const client = createAuthTransport({ baseURL, adapter })
    client.subscribe((event) => events.push(event))
    const assertion = expect(client.currentUser()).rejects.toMatchObject({
      response: { status: 409 },
    })
    await vi.runAllTimersAsync()
    await assertion
    expect(calls).toBe(1)
    expect(events).toEqual([])
    const offline = createAuthTransport({
      baseURL,
      adapter: async (config) => {
        throw new AxiosError("Offline", "ERR_NETWORK", config)
      },
    })
    await expect(offline.currentUser()).rejects.toMatchObject({
      code: "ERR_NETWORK",
    })
  })

  it("discards a stale response after the user signs in", async () => {
    let release: (() => void) | undefined
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === "/auth/csrf-token")
        return reply(config, { csrfToken: "csrf" })
      if (config.url === "/auth/sign-in")
        return reply(config, { user, csrfToken: "new" })
      await new Promise<void>((resolve) => {
        release = resolve
      })
      return reply(config, { user: { ...user, id: "old-user" } })
    }
    const client = createAuthTransport({ baseURL, adapter })
    const stale = client.currentUser()
    const assertion = expect(stale).rejects.toBeInstanceOf(CanceledError)
    await client.request.post("/auth/sign-in", {})
    release!()
    await assertion
  })

  it("broadcasts changes immediately without transmitting credentials or user details", async () => {
    const channels: Array<{ onmessage?: (event: { data: unknown }) => void }> =
      []
    const messages: unknown[] = []
    vi.stubGlobal(
      "BroadcastChannel",
      class {
        onmessage?: (event: { data: unknown }) => void
        constructor() {
          channels.push(this)
        }
        postMessage(data: unknown) {
          messages.push(data)
          for (const channel of channels)
            if (channel !== this) channel.onmessage?.({ data })
        }
        close() {}
      }
    )
    const adapter: AxiosAdapter = async (config) =>
      reply(
        config,
        config.url === "/auth/csrf-token"
          ? { csrfToken: "csrf" }
          : { user, csrfToken: "new" }
      )
    const first = createAuthTransport({ baseURL, adapter })
    const second = createAuthTransport({ baseURL, adapter })
    const remote: SessionEvent[] = []
    second.subscribe((event) => remote.push(event))
    const disconnect1 = first.connect(),
      disconnect2 = second.connect()
    await first.request.post("/auth/sign-in", {})
    expect(remote).toEqual([{ type: "changed" }])
    await first.request.post("/auth/sign-out", {})
    expect(remote[1]).toEqual({ type: "signed-out", user: null })
    expect(messages).toEqual([{ type: "signed-in" }, { type: "signed-out" }])
    disconnect1()
    disconnect2()
  })
})
