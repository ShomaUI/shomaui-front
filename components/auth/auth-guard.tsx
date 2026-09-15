"use client"

import { useEffect, type PropsWithChildren } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/providers/auth/auth-provider"
import { authHref, safeReturnTo } from "@/lib/auth/flow"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function AuthGuard({ children }: PropsWithChildren) {
  const auth = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  useEffect(() => {
    if (auth.status === "guest")
      router.replace(
        authHref("/sign-in", safeReturnTo(pathname + window.location.search))
      )
  }, [auth.status, pathname, router])
  if (auth.status === "error")
    return (
      <div
        className="flex min-h-svh flex-col items-center justify-center gap-4 p-6"
        role="alert"
      >
        <p>We couldn&apos;t check your session. Please try again.</p>
        <Button onClick={auth.retry}>Retry</Button>
      </div>
    )
  if (auth.status !== "authenticated")
    return (
      <div
        className="flex min-h-svh items-center justify-center gap-3"
        role="status"
      >
        <Spinner aria-hidden="true" /> Checking your session…
      </div>
    )
  return children
}
