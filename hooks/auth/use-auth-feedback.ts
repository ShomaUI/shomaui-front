"use client"

import { useState } from "react"
import { retryAfterSeconds } from "@/lib/auth/errors"
import { secondsRemaining, useAuthClock } from "./use-auth-flow"

export function useAuthFeedback() {
  const [error, setError] = useState<unknown>(null)
  const [cooldown, setCooldown] = useState({ expiresAt: 0, startedAt: 0 })
  const now = useAuthClock()
  return {
    error,
    wait: secondsRemaining(
      cooldown.expiresAt,
      Math.max(now, cooldown.startedAt)
    ),
    clear: () => setError(null),
    report: (failure: unknown) => {
      setError(failure)
      const startedAt = Date.now()
      const wait = retryAfterSeconds(failure)
      setCooldown({ expiresAt: wait ? startedAt + wait * 1000 : 0, startedAt })
    },
  }
}
