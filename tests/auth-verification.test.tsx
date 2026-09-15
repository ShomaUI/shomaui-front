import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { VerificationForm } from "@/components/auth/verification-form"

const mock = vi.hoisted(() => ({ execute: vi.fn(), replace: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mock.replace }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/hooks/auth/use-auth-mutation", () => ({
  useAuthMutation: () => ({ execute: mock.execute, isPending: false }),
}))
vi.mock("@/hooks/auth/use-auth-flow", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/auth/use-auth-flow")>()),
  useAuthFlow: () => ({
    ready: true,
    flow: {
      kind: "sign-up",
      phone: "+998901234567",
      challengeId: "bda99a95-f081-4ec3-9e8f-72a4d23eaf35",
      next: "/account",
      codeExpiresAt: Date.now() + 300_000,
      resendAt: Date.now() + 60_000,
      flowExpiresAt: Date.now() + 1800_000,
    },
  }),
}))
vi.mock("@/components/ui/input-otp", () => ({
  InputOTP: ({
    value,
    onChange,
    onComplete,
  }: {
    value: string
    onChange: (value: string) => void
    onComplete: (value: string) => void
  }) => (
    <input
      aria-label="Verification code"
      value={value}
      onChange={(event) => {
        onChange(event.target.value)
        if (event.target.value.length === 6) onComplete(event.target.value)
      }}
    />
  ),
  InputOTPGroup: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  InputOTPSlot: () => null,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("OTP submission", () => {
  it("sends a completed code once even if the form is also submitted immediately", async () => {
    let finish: ((value: unknown) => void) | undefined
    mock.execute.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        })
    )
    render(<VerificationForm kind="sign-up" />)
    const input = screen.getByLabelText("Verification code")
    fireEvent.change(input, { target: { value: "123456" } })
    fireEvent.submit(input.closest("form")!)
    expect(mock.execute).toHaveBeenCalledTimes(1)
    expect(mock.execute).toHaveBeenCalledWith({
      challengeId: "bda99a95-f081-4ec3-9e8f-72a4d23eaf35",
      code: "123456",
    })
    await act(async () => finish!({ user: {}, csrfToken: "csrf" }))
    expect(mock.replace).toHaveBeenCalledWith("/account")
  })
})
