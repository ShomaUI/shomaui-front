import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  AuthProvider,
  authQueryKey,
  useAuth,
} from "@/providers/auth/auth-provider"
import type { SessionEvent } from "@/lib/auth/types"

const mock = vi.hoisted(() => ({
  currentUser: vi.fn(),
  listeners: new Set<(event: SessionEvent) => void>(),
}))
vi.mock("@/hooks/api/use-api", () => ({
  authTransport: {
    currentUser: mock.currentUser,
    connect: () => () => {},
    subscribe: (listener: (event: SessionEvent) => void) => {
      mock.listeners.add(listener)
      return () => mock.listeners.delete(listener)
    },
  },
}))
const user = {
  id: "one",
  phone: "+998901234567",
  phoneVerifiedAt: "2026-01-01",
  createdAt: "2026-01-01",
}
function Probe() {
  const auth = useAuth()
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="user">{auth.user?.id}</span>
      <button onClick={auth.retry}>Retry</button>
    </div>
  )
}
const clients: QueryClient[] = []
function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  clients.push(client)
  render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>
  )
  return client
}
function emit(event: SessionEvent) {
  act(() => {
    mock.listeners.forEach((listener) => listener(event))
  })
}

beforeEach(() => {
  mock.currentUser.mockReset()
  mock.listeners.clear()
})
afterEach(() => {
  cleanup()
  clients.splice(0).forEach((client) => client.clear())
})

describe("AuthProvider", () => {
  it("keeps temporary errors distinct from a guest and supports retry", async () => {
    mock.currentUser
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValue(user)
    setup()
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("error")
    )
    act(() => screen.getByText("Retry").click())
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("authenticated")
    )
  })

  it("replaces the current user and clears private cache on session events", async () => {
    mock.currentUser.mockResolvedValue(user)
    const client = setup()
    await waitFor(() =>
      expect(screen.getByTestId("user").textContent).toBe("one")
    )
    client.setQueryData(["courses", "one"], ["private"])
    emit({ type: "signed-in", user: { ...user, id: "two" } })
    await waitFor(() =>
      expect(screen.getByTestId("user").textContent).toBe("two")
    )
    expect(client.getQueryData(["courses", "one"])).toBeUndefined()
    emit({ type: "signed-out", user: null })
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("guest")
    )
    expect(client.getQueryData(authQueryKey)).toBeNull()
  })

  it("cancels a pending identity read when another tab signs out", async () => {
    let complete: ((value: typeof user) => void) | undefined
    mock.currentUser.mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = resolve
        })
    )
    const client = setup()
    await waitFor(() => expect(mock.currentUser).toHaveBeenCalled())
    emit({ type: "signed-out", user: null })
    await act(async () => {
      complete!(user)
    })
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("guest")
    )
    expect(client.getQueryData(authQueryKey)).toBeNull()
  })

  it("refetches the user for a remote sign-in instead of trusting broadcast data", async () => {
    mock.currentUser.mockResolvedValueOnce(null).mockResolvedValue(user)
    setup()
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("guest")
    )
    emit({ type: "changed" })
    await waitFor(() =>
      expect(screen.getByTestId("user").textContent).toBe("one")
    )
    expect(mock.currentUser).toHaveBeenCalledTimes(2)
  })
})
