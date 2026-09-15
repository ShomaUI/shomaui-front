"use client"

import { useAuth } from "@/providers/auth/auth-provider"
import { useSignOut } from "@/hooks/auth/use-sign-out"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export default function AccountPage() {
  const { user } = useAuth()
  const { pending, signOut } = useSignOut()
  return (
    <main className="flex min-h-svh flex-col gap-3 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Shaxsiy kabinet</h1>
      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
        Shaxsiy ta’lim faoliyatingiz, kurslaringiz va arizalaringiz uchun
        kabinet.
      </p>
      <p className="text-sm" aria-label="Phone number">
        {user?.phone}
      </p>
      <Button
        className="w-fit"
        variant="outline"
        disabled={pending}
        onClick={() => void signOut()}
      >
        {pending && <Spinner aria-hidden="true" />}
        {pending ? "Signing out…" : "Sign out"}
      </Button>
    </main>
  )
}
