"use client"

import { useRef } from "react"
import { toast } from "sonner"
import { useAuthMutation } from "./use-auth-mutation"
import { authErrorMessage } from "@/lib/auth/errors"
import { clearAuthFlows } from "@/lib/auth/flow"

export function useSignOut() {
  const mutation = useAuthMutation<void>("/auth/sign-out")
  const busy = useRef(false)
  return {
    pending: mutation.isPending,
    signOut: async () => {
      if (busy.current) return
      busy.current = true
      try {
        await mutation.execute({})
        clearAuthFlows()
        // The account guard may already be redirecting after the session event.
        // A document replacement makes explicit logout's destination definitive.
        window.location.replace("/")
      } catch (error) {
        toast.error(authErrorMessage(error))
      } finally {
        busy.current = false
      }
    },
  }
}
