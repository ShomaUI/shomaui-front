import { z } from "zod"

export const phoneSchema = z
  .string()
  .regex(/^\+998\d{9}$/, "Enter a valid Uzbek phone number.")

export const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters.")
  .max(128, "Password must be 128 characters or fewer.")

export const credentialsSchema = z.object({
  phone: phoneSchema,
  password: passwordSchema,
})

export const forgotPasswordSchema = z.object({ phone: phoneSchema })

export const newPasswordSchema = z.object({ password: passwordSchema })

export type CredentialsValues = z.infer<typeof credentialsSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type NewPasswordValues = z.infer<typeof newPasswordSchema>
