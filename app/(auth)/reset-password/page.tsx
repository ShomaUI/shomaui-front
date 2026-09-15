"use client"

import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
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
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  newPasswordSchema,
  type NewPasswordValues,
} from "@/lib/auth-validation"

const Index = () => {
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "" },
  })

  const submit = () => {
    toast.info("This feature is not available yet.")
  }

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
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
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

        <Button type="submit" className="h-11 w-full">
          Save password
        </Button>
      </form>

      <Button
        variant="link"
        nativeButton={false}
        render={<Link href="/forgot-password" />}
      >
        Restart verification
      </Button>
    </div>
  )
}

export default Index
