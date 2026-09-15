"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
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

const Index = () => {
  const [code, setCode] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const invalid = submitted && !/^\d{6}$/.test(code)

  const submit = (value: string) => {
    setSubmitted(true)
    if (!/^\d{6}$/.test(value)) return
    toast.info("This feature is not available yet.")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Verify your phone
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Enter your 6-digit phone verification code.
        </p>
      </div>
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          submit(code)
        }}
      >
        <FieldGroup>
          <Field data-invalid={invalid} className="items-center">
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
              onChange={(value) => {
                setCode(value)
                setSubmitted(false)
              }}
              onComplete={submit}
              aria-invalid={invalid}
              aria-describedby={
                invalid
                  ? "verification-code-help verification-code-error"
                  : "verification-code-help"
              }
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
              Enter all 6 digits.
            </FieldDescription>
          </Field>
        </FieldGroup>
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={code.length !== 6}
        >
          Verify code
        </Button>
        <div className="flex flex-col items-center gap-1 text-sm">
          <span className="text-muted-foreground">
            Didn&apos;t receive a code?
          </span>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => toast.info("This feature is not available yet.")}
          >
            Resend code
          </Button>
        </div>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link className="underline" href="/sign-in">
          Sign in
        </Link>{" "}
        or{" "}
        <Link className="underline" href="/forgot-password">
          reset your password
        </Link>
        .
      </p>
      <Button
        variant="link"
        nativeButton={false}
        render={<Link href="/sign-up" />}
      >
        Change phone number
      </Button>
    </div>
  )
}

export default Index
