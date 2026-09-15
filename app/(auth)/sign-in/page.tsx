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
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Enter your phone number and password to access your account.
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
                <FieldLabel htmlFor="sign-in-phone">Phone number</FieldLabel>
                <PhoneInput
                  id="sign-in-phone"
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
                  aria-describedby="sign-in-phone-error"
                  variant="lg"
                  className="[&_button]:h-11 [&_input]:h-11"
                />
                <FieldError
                  id="sign-in-phone-error"
                  errors={[fieldState.error]}
                />
              </Field>
            )}
          />
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupInput
                {...register("password")}
                id="sign-in-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                maxLength={128}
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="sign-in-password-error"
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
              id="sign-in-password-error"
              errors={[errors.password]}
            />
          </Field>
        </FieldGroup>
        <div className="flex justify-end">
          <Button
            variant="link"
            size="sm"
            nativeButton={false}
            render={<Link href="/forgot-password" />}
          >
            Forgot password?
          </Button>
        </div>
        <Button type="submit" className="h-11 w-full">
          Sign in
        </Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <span className="text-sm text-muted-foreground">
          Don&apos;t have an account?
        </span>
        <Button
          variant="link"
          size="sm"
          nativeButton={false}
          render={<Link href="/sign-up" />}
        >
          Sign up
        </Button>
      </div>
      <FieldDescription className="text-center">
        Your information is only used to access your Talimio account.
      </FieldDescription>
    </div>
  )
}

export default Index
