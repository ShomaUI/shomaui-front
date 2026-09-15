"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { useAuthMutation } from "@/hooks/auth/use-auth-mutation"
import { useAuthFeedback } from "@/hooks/auth/use-auth-feedback"
import { useAuthClock, useResetGrant } from "@/hooks/auth/use-auth-flow"
import { AuthFeedback, applyFieldErrors } from "@/components/auth/auth-feedback"
import { authHref, clearAuthFlows, clearResetGrant } from "@/lib/auth/flow"
import { errorBody } from "@/lib/auth/errors"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import {
  newPasswordSchema,
  type NewPasswordValues,
} from "@/lib/auth-validation"

const Index = () => {
  const [showPassword, setShowPassword] = useState(false)
  const mutation = useAuthMutation<{ success: boolean }, NewPasswordValues>(
    "/auth/reset-password"
  )
  const pending = mutation.isPending
  const busy = useRef(false)
  const completed = useRef(false)
  const router = useRouter()
  const feedback = useAuthFeedback()
  const { grant, ready } = useResetGrant()
  const now = useAuthClock()
  const next = grant?.next ?? "/account"
  const expired = !grant || grant.expiresAt <= now
  useEffect(() => {
    if (ready && expired && !completed.current)
      router.replace(authHref("/forgot-password", next))
  }, [ready, expired, router, next])
  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "" },
  })

  const submit = async (values: NewPasswordValues) => {
    if (busy.current || feedback.wait || expired) return
    busy.current = true
    feedback.clear()
    try {
      await mutation.execute(values)
      completed.current = true
      resetField("password")
      clearAuthFlows()
      toast.success(
        "Your password has been updated. Sign in with your new password."
      )
      router.replace(authHref("/sign-in", next))
    } catch (error) {
      if (errorBody(error)?.code === "INVALID_RESET_GRANT") {
        completed.current = true
        clearResetGrant()
        toast.error(
          "Your password reset has expired. Request a new verification code."
        )
        router.replace(authHref("/forgot-password", next))
      } else {
        feedback.report(error)
        applyFieldErrors(error, setError, ["password"])
      }
    } finally {
      busy.current = false
    }
  }

  if (!ready || expired) return <p role="status">Loading password reset…</p>

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create a new password
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Choose a new password to secure your Talimio account.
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
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="reset-password">New password</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupInput
                {...register("password")}
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={128}
                placeholder="At least 6 characters"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="reset-password-help reset-password-error"
                disabled={pending}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={pending}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {errors.password ? (
              <FieldError
                id="reset-password-error"
                errors={[errors.password]}
              />
            ) : (
              <FieldDescription id="reset-password-help">
                Use at least 6 characters.
              </FieldDescription>
            )}
          </Field>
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
          {pending ? "Saving password…" : "Save password"}
        </Button>
      </form>

      <Button
        variant="link"
        nativeButton={false}
        render={
          <Link
            href={authHref("/forgot-password", next)}
            onClick={clearResetGrant}
          />
        }
      >
        Restart verification
      </Button>
    </div>
  )
}

export default Index
