"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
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
import {
  credentialsSchema,
  type CredentialsValues,
} from "@/lib/auth-validation"

const Index = () => {
  const [showPassword, setShowPassword] = useState(false)
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CredentialsValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { phone: "", password: "" },
  })

  const submit = () => {
    toast.info("This feature is not available yet.")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create your account
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Start with your phone number and a secure password.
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
                <FieldLabel htmlFor="sign-up-phone">Phone number</FieldLabel>
                <PhoneInput
                  id="sign-up-phone"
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
                  aria-describedby="sign-up-phone-error"
                  variant="lg"
                  className="[&_button]:h-11 [&_input]:h-11"
                />
                <FieldError
                  id="sign-up-phone-error"
                  errors={[fieldState.error]}
                />
              </Field>
            )}
          />
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="sign-up-password">Password</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupInput
                {...register("password")}
                id="sign-up-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={128}
                placeholder="At least 6 characters"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="sign-up-password-error"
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
            <FieldError
              id="sign-up-password-error"
              errors={[errors.password]}
            />
            {!errors.password && (
              <FieldDescription>Use at least 6 characters.</FieldDescription>
            )}
          </Field>
        </FieldGroup>

        <Button type="submit" className="h-11 w-full">
          Sign up
        </Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <span className="text-sm text-muted-foreground">
          Already have an account?
        </span>
        <Button
          variant="link"
          size="sm"
          nativeButton={false}
          render={<Link href="/sign-in" />}
        >
          Sign in
        </Button>
      </div>
    </div>
  )
}

export default Index
