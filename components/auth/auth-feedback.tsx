"use client"

import type { FieldValues, Path, UseFormSetError } from "react-hook-form"
import { authErrorMessage, errorBody } from "@/lib/auth/errors"

export function AuthFeedback({
  error,
  wait = 0,
}: {
  error: unknown
  wait?: number
}) {
  if (!error && !wait) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {error ? authErrorMessage(error) : "Please wait before trying again."}
      {wait > 0 ? ` Try again in ${wait}s.` : ""}
    </p>
  )
}

export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Path<T>[]
) {
  const errors = errorBody(error)?.fieldErrors
  for (const field of fields) {
    if (errors?.[field]?.length)
      setError(field, { type: "server", message: errors[field].join(" ") })
  }
}
