import { act, cleanup, renderHook } from "@testing-library/react"
import { AxiosError, AxiosHeaders } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useAuthFeedback } from "@/hooks/auth/use-auth-feedback"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("auth feedback cooldown", () => {
  it("does not invent a cooldown for a normal login error", () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    const { result } = renderHook(useAuthFeedback)
    vi.setSystemTime(1500)
    act(() => result.current.report(new Error("Invalid credentials")))
    expect(result.current.wait).toBe(0)
  })

  it("starts at the server Retry-After value even between clock ticks", () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    const { result } = renderHook(useAuthFeedback)
    vi.setSystemTime(1500)
    const headers = new AxiosHeaders({ "retry-after": "60" })
    const error = new AxiosError(
      "Rate limited",
      undefined,
      undefined,
      undefined,
      {
        data: { code: "RATE_LIMITED", statusCode: 429, message: "Wait" },
        status: 429,
        statusText: "Too Many Requests",
        headers,
        config: { headers: new AxiosHeaders() },
      }
    )
    act(() => result.current.report(error))
    expect(result.current.wait).toBe(60)
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.wait).toBe(0)
  })
})
