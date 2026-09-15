"use client"

import { useEffect, type PropsWithChildren } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/providers/auth/auth-provider"
import { safeReturnTo } from "@/lib/auth/flow"
import { Spinner } from "@/components/ui/spinner"

export function AuthEntry({ children }: PropsWithChildren) {
  const { status } = useAuth()
  const pathname = usePathname()
  const next = safeReturnTo(useSearchParams().get("next"))
  const router = useRouter()
  const guestOnly = ["/sign-in", "/sign-up", "/verify"].includes(pathname)
  useEffect(() => {
    if (guestOnly && status === "authenticated") router.replace(next)
  }, [guestOnly, status, next, router])
  if (guestOnly && (status === "loading" || status === "authenticated"))
    return (
      <div role="status" className="flex items-center justify-center gap-3">
        <Spinner aria-hidden="true" /> Checking your session…
      </div>
    )
  return children
}
