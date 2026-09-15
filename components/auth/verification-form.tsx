"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import {
  useAuthFlow,
  useAuthClock,
  secondsRemaining,
} from "@/hooks/auth/use-auth-flow"
import { useAuthMutation } from "@/hooks/auth/use-auth-mutation"
import { useAuthFeedback } from "@/hooks/auth/use-auth-feedback"
import {
  authHref,
  clearAuthFlows,
  clearFlow,
  delayResend,
  safeReturnTo,
  saveResetGrant,
  updateFlow,
  type FlowKind,
} from "@/lib/auth/flow"
import { retryAfterSeconds, errorBody } from "@/lib/auth/errors"
import type {
  ChallengeResponse,
  LoginResponse,
  ResetVerificationResponse,
  Verification,
} from "@/lib/auth/types"
import { AuthFeedback } from "./auth-feedback"

export function VerificationForm({ kind }: { kind: FlowKind }) {
  const resetting = kind === "reset-password"
  const { flow, ready } = useAuthFlow(kind)
  const now = useAuthClock()
  const [code, setCode] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const feedback = useAuthFeedback()
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = flow?.next ?? safeReturnTo(searchParams.get("next"))
  const startPath = resetting ? "/forgot-password" : "/sign-up"
  const verify = useAuthMutation<
    LoginResponse | ResetVerificationResponse,
    Verification
  >(resetting ? "/auth/reset-verify" : "/auth/verify")
  const resend = useAuthMutation<ChallengeResponse, { challengeId: string }>(
    "/auth/resend-code"
  )
  const busy = useRef(false)
  const completed = useRef(false)
  const pending = verify.isPending || resend.isPending
  const expiredFlow = !flow || flow.flowExpiresAt <= now
  const codeSeconds = secondsRemaining(flow?.codeExpiresAt ?? 0, now)
  const resendSeconds = secondsRemaining(flow?.resendAt ?? 0, now)
  const invalid = submitted && !/^\d{6}$/.test(code)
  const codeError = errorBody(feedback.error)?.code === "INVALID_CODE"

  useEffect(() => {
    if (ready && expiredFlow && !completed.current)
      router.replace(authHref(startPath, next))
  }, [ready, expiredFlow, router, startPath, next])

  const submit = async (value: string) => {
    setSubmitted(true)
    if (
      !flow ||
      expiredFlow ||
      !/^\d{6}$/.test(value) ||
      !codeSeconds ||
      busy.current ||
      feedback.wait
    )
      return
    busy.current = true
    feedback.clear()
    try {
      const result = await verify.execute({
        challengeId: flow.challengeId,
        code: value,
      })
      completed.current = true
      if (resetting) {
        saveResetGrant((result as ResetVerificationResponse).expiresIn, next)
        clearFlow(kind)
        router.replace(authHref("/reset-password", next))
      } else {
        clearAuthFlows()
        router.replace(next)
      }
    } catch (error) {
      feedback.report(error)
    } finally {
      busy.current = false
    }
  }

  const resendCode = async () => {
    if (!flow || busy.current || resendSeconds || feedback.wait) return
    busy.current = true
    feedback.clear()
    try {
      const result = await resend.execute({ challengeId: flow.challengeId })
      updateFlow(flow, result)
      setCode("")
      setSubmitted(false)
    } catch (error) {
      feedback.report(error)
      const wait = retryAfterSeconds(error)
      if (wait) delayResend(flow, wait)
    } finally {
      busy.current = false
    }
  }

  if (!ready || expiredFlow) return <p role="status">Loading verification…</p>
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {resetting ? "Verify reset code" : "Verify your phone"}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          {resetting
            ? "If an account exists, a 6-digit reset code has been sent to"
            : "If this phone can be registered, a 6-digit verification code has been sent to"}{" "}
          <span className="font-medium whitespace-nowrap">{flow.phone}</span>.
        </p>
      </div>
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          void submit(code)
        }}
      >
        <FieldGroup>
          <Field data-invalid={invalid || codeError} className="items-center">
            <FieldLabel htmlFor="verification-code">
              Verification code
            </FieldLabel>
            <InputOTP
              id="verification-code"
              containerClassName="-mx-3 w-[calc(100%+1.5rem)] justify-center"
              value={code}
              maxLength={6}
              inputMode="numeric"
              pattern="^[0-9]*$"
              autoComplete="one-time-code"
              autoFocus
              disabled={pending || !codeSeconds}
              onChange={(value) => {
                setCode(value)
                setSubmitted(false)
              }}
              onComplete={(value) => void submit(value)}
              aria-invalid={invalid || codeError}
              aria-describedby="verification-code-help verification-code-error"
            >
              <InputOTPGroup className="gap-1 rounded-none">
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot
                    key={index}
                    index={index}
                    className="size-12 shrink-0 rounded-lg border first:rounded-lg last:rounded-lg"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {invalid && (
              <FieldError
                id="verification-code-error"
                errors={[{ message: "Enter all 6 digits." }]}
              />
            )}
            <FieldDescription
              id="verification-code-help"
              className="text-center"
            >
              {codeSeconds
                ? `Code expires in ${Math.floor(codeSeconds / 60)}:${String(codeSeconds % 60).padStart(2, "0")}.`
                : "This code has expired. Request a new code below."}
            </FieldDescription>
          </Field>
        </FieldGroup>
        <AuthFeedback error={feedback.error} wait={feedback.wait} />
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={
            pending || code.length !== 6 || !codeSeconds || feedback.wait > 0
          }
        >
          {verify.isPending && (
            <Spinner aria-hidden="true" data-icon="inline-start" />
          )}
          {verify.isPending ? "Verifying…" : "Verify code"}
        </Button>
        <div className="flex flex-col items-center gap-1 text-sm">
          <span className="text-muted-foreground">
            Didn&apos;t receive a code?
          </span>
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={pending || resendSeconds > 0 || feedback.wait > 0}
            onClick={() => void resendCode()}
          >
            {resend.isPending
              ? "Sending code…"
              : resendSeconds
                ? `Resend code in ${resendSeconds}s`
                : "Resend code"}
          </Button>
        </div>
      </form>
      {!resetting && (
        <p className="text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link className="underline" href={authHref("/sign-in", next)}>
            Sign in
          </Link>{" "}
          or{" "}
          <Link className="underline" href={authHref("/forgot-password", next)}>
            reset your password
          </Link>
          .
        </p>
      )}
      <Button
        variant="link"
        nativeButton={false}
        render={
          <Link
            href={authHref(startPath, next)}
            onClick={() => clearFlow(kind)}
          />
        }
      >
        Change phone number
      </Button>
      {resetting && (
        <Button
          variant="link"
          nativeButton={false}
          render={<Link href={authHref("/sign-in", next)} />}
        >
          Back to sign in
        </Button>
      )}
    </div>
  )
}
