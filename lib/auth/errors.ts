import axios from "axios"
import type { ApiErrorBody } from "./types"

export function errorBody(error: unknown): ApiErrorBody | undefined {
  if (!axios.isAxiosError<ApiErrorBody>(error)) return
  const body = error.response?.data
  return body && typeof body.code === "string" ? body : undefined
}

export function retryAfterSeconds(error: unknown): number {
  if (!axios.isAxiosError(error)) return 0
  const value = Number(error.response?.headers["retry-after"])
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : 0
}

export function authErrorMessage(error: unknown): string {
  const body = errorBody(error)
  if (body?.code === "INVALID_CODE")
    return "The code is incorrect, expired, or already used. Try again or request a new code."
  if (body?.code === "INVALID_RESET_GRANT")
    return "Your password reset has expired. Request a new verification code."
  if (body?.code === "RATE_LIMITED")
    return "Too many attempts. Please wait before trying again."
  if (body?.code === "REFRESH_ALREADY_ROTATED")
    return "Your session is updating in another tab. Please try again."
  if (body && body.statusCode < 500) return body.message
  return "We couldn't connect to the authentication service. Please try again."
}
