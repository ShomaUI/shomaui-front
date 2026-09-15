"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { PhoneInput } from "@/components/reui/phone-input"
import { Spinner } from "@/components/ui/spinner"
import {
  credentialsSchema,
  type CredentialsValues,
} from "@/lib/auth-validation"
import { useAuthMutation } from "@/hooks/auth/use-auth-mutation"
import { useAuthFeedback } from "@/hooks/auth/use-auth-feedback"
import {
  authHref,
  clearAuthFlows,
  safeReturnTo,
  startFlow,
} from "@/lib/auth/flow"
import type { ChallengeResponse, LoginResponse } from "@/lib/auth/types"
import { applyFieldErrors, AuthFeedback } from "./auth-feedback"

export function CredentialsForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const signingUp = mode === "sign-up"
  const [showPassword, setShowPassword] = useState(false)
  const busy = useRef(false)
  const router = useRouter()
  const next = safeReturnTo(useSearchParams().get("next"))
  const feedback = useAuthFeedback()
  const mutation = useAuthMutation<
    LoginResponse | ChallengeResponse,
    CredentialsValues
  >(`/auth/${mode}`)
  const {
    control,
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
  } = useForm<CredentialsValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { phone: "", password: "" },
  })
  const pending = mutation.isPending
  const submit = async (values: CredentialsValues) => {
    if (busy.current || feedback.wait) return
    busy.current = true
    feedback.clear()
    try {
      const result = await mutation.execute(values)
      resetField("password")
      if (signingUp) {
        startFlow("sign-up", values.phone, result as ChallengeResponse, next)
        router.push(authHref("/verify", next))
      } else {
        clearAuthFlows()
        router.replace(next)
      }
    } catch (error) {
      feedback.report(error)
      applyFieldErrors(error, setError, ["phone", "password"])
    } finally {
      busy.current = false
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {signingUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          {signingUp
            ? "Start with your phone number and a secure password."
            : "Enter your phone number and password to access your account."}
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
                <FieldLabel htmlFor={`${mode}-phone`}>Phone number</FieldLabel>
                <PhoneInput
                  id={`${mode}-phone`}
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
                  aria-describedby={`${mode}-phone-error`}
                  variant="lg"
                  className="[&_button]:h-11 [&_input]:h-11"
                  disabled={pending}
                />
                <FieldError
                  id={`${mode}-phone-error`}
                  errors={[fieldState.error]}
                />
              </Field>
            )}
          />
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor={`${mode}-password`}>Password</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupInput
                {...register("password")}
                id={`${mode}-password`}
                type={showPassword ? "text" : "password"}
                autoComplete={signingUp ? "new-password" : "current-password"}
                maxLength={128}
                placeholder={
                  signingUp ? "At least 6 characters" : "Enter your password"
                }
                aria-invalid={Boolean(errors.password)}
                aria-describedby={`${mode}-password-error`}
                disabled={pending}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={pending}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldError
              id={`${mode}-password-error`}
              errors={[errors.password]}
            />
            {signingUp && !errors.password && (
              <FieldDescription>Use at least 6 characters.</FieldDescription>
            )}
          </Field>
        </FieldGroup>
        {!signingUp && (
          <div className="flex justify-end">
            <Button
              variant="link"
              size="sm"
              nativeButton={false}
              render={<Link href={authHref("/forgot-password", next)} />}
            >
              Forgot password?
            </Button>
          </div>
        )}
        <AuthFeedback error={feedback.error} wait={feedback.wait} />
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={pending || feedback.wait > 0}
        >
          {pending && <Spinner aria-hidden="true" data-icon="inline-start" />}
          {pending
            ? signingUp
              ? "Creating account…"
              : "Signing in…"
            : signingUp
              ? "Sign up"
              : "Sign in"}
        </Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <span className="text-sm text-muted-foreground">
          {signingUp ? "Already have an account?" : "Don't have an account?"}
        </span>
        <Button
          variant="link"
          size="sm"
          nativeButton={false}
          render={
            <Link href={authHref(signingUp ? "/sign-in" : "/sign-up", next)} />
          }
        >
          {signingUp ? "Sign in" : "Sign up"}
        </Button>
      </div>
      {!signingUp && (
        <FieldDescription className="text-center">
          Your information is only used to access your Talimio account.
        </FieldDescription>
      )}
    </div>
  )
}
