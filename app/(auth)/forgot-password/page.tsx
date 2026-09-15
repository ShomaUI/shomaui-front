"use client"

import Link from "next/link"
import { useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthMutation } from "@/hooks/auth/use-auth-mutation"
import { useAuthFeedback } from "@/hooks/auth/use-auth-feedback"
import { AuthFeedback, applyFieldErrors } from "@/components/auth/auth-feedback"
import {
  authHref,
  safeReturnTo,
  startFlow,
  clearResetGrant,
} from "@/lib/auth/flow"
import type { ChallengeResponse } from "@/lib/auth/types"

import { PhoneInput } from "@/components/reui/phone-input"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/lib/auth-validation"

const Index = () => {
  const mutation = useAuthMutation<ChallengeResponse, ForgotPasswordValues>(
    "/auth/forgot-password"
  )
  const pending = mutation.isPending
  const busy = useRef(false)
  const feedback = useAuthFeedback()
  const router = useRouter()
  const next = safeReturnTo(useSearchParams().get("next"))
  const { control, handleSubmit, setError } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { phone: "" },
  })

  const submit = async (values: ForgotPasswordValues) => {
    if (busy.current || feedback.wait) return
    busy.current = true
    feedback.clear()
    try {
      const result = await mutation.execute(values)
      clearResetGrant()
      startFlow("reset-password", values.phone, result, next)
      router.push(authHref("/reset-verify", next))
    } catch (error) {
      feedback.report(error)
      applyFieldErrors(error, setError, ["phone"])
    } finally {
      busy.current = false
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Forgot password?
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Enter the phone number linked to your Talimio account.
        </p>
      </div>

      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          void handleSubmit(submit)(event)
        }}
      >
        <FieldGroup>
          <Controller
            name="phone"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={Boolean(fieldState.error)}>
                <FieldLabel htmlFor="forgot-phone">Phone number</FieldLabel>
                <PhoneInput
                  id="forgot-phone"
                  name={field.name}
                  value={field.value || undefined}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  countries={["UZ"]}
                  defaultCountry="UZ"
                  international
                  countryCallingCodeEditable={false}
                  countrySelectProps={{ disabled: true }}
                  labels={{
                    UZ: "Uzbekistan",
                    country: "Country",
                    phone: "Phone number",
                  }}
                  autoComplete="tel"
                  placeholder="+998 90 123 45 67"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby="forgot-phone-error"
                  variant="lg"
                  className="[&_button]:h-11 [&_input]:h-11"
                  disabled={pending}
                />
                <FieldError
                  id="forgot-phone-error"
                  errors={[fieldState.error]}
                />
              </Field>
            )}
          />
        </FieldGroup>

        <AuthFeedback error={feedback.error} wait={feedback.wait} />
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={pending || feedback.wait > 0}
        >
          {pending ? (
            <Spinner aria-hidden="true" data-icon="inline-start" />
          ) : null}
          {pending ? "Sending code…" : "Send verification code"}
        </Button>
      </form>

      <Button
        variant="link"
        nativeButton={false}
        render={<Link href={authHref("/sign-in", next)} />}
      >
        Back to sign in
      </Button>
    </div>
  )
}

export default Index
