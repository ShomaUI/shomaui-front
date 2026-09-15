"use client"

import * as React from "react"
import Link from "next/link"
import {
  Check,
  Laptop,
  Moon,
  Sun,
  UserRound,
  LogIn,
  LogOut,
  UserPlus,
} from "lucide-react"
import { useAuth } from "@/providers/auth/auth-provider"
import { useSignOut } from "@/hooks/auth/use-sign-out"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropDrawer,
  DropDrawerContent,
  DropDrawerGroup,
  DropDrawerItem,
  DropDrawerSeparator,
  DropDrawerSub,
  DropDrawerSubContent,
  DropDrawerSubTrigger,
  DropDrawerTrigger,
} from "@/components/ui/dropdrawer"

const Index = () => {
  const auth = useAuth()
  const { pending, signOut } = useSignOut()
  const { theme, setTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    subscribeToMount,
    getClientMountSnapshot,
    getServerMountSnapshot
  )

  return (
    <DropDrawer>
      <DropDrawerTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/80"
            aria-label="Profil"
          >
            <UserRound aria-hidden="true" />
          </Button>
        }
      />
      <DropDrawerContent className="md:w-52">
        <DropDrawerGroup>
          {auth.status === "loading" && (
            <p
              className="px-3 py-2 text-sm text-muted-foreground"
              role="status"
            >
              Checking session…
            </p>
          )}
          {auth.status === "error" && (
            <DropDrawerItem onClick={auth.retry}>
              Retry session check
            </DropDrawerItem>
          )}
          {auth.status === "guest" && (
            <>
              <DropDrawerItem render={<Link href="/sign-in" />}>
                <LogIn aria-hidden="true" />
                <span>Sign in</span>
              </DropDrawerItem>
              <DropDrawerItem render={<Link href="/sign-up" />}>
                <UserPlus aria-hidden="true" />
                <span>Sign up</span>
              </DropDrawerItem>
            </>
          )}
          {auth.status === "authenticated" && (
            <>
              <p className="px-3 py-2 text-sm text-muted-foreground">
                {auth.user?.phone}
              </p>
              <DropDrawerItem render={<Link href="/account" />}>
                <UserRound aria-hidden="true" />
                <span>Shaxsiy kabinet</span>
              </DropDrawerItem>
              <DropDrawerItem disabled={pending} onClick={() => void signOut()}>
                <LogOut aria-hidden="true" />
                <span>{pending ? "Signing out…" : "Sign out"}</span>
              </DropDrawerItem>
            </>
          )}
        </DropDrawerGroup>
        <DropDrawerSeparator />
        <DropDrawerGroup>
          <DropDrawerSub id="display-mode">
            <DropDrawerSubTrigger title="Display mode">
              <Laptop aria-hidden="true" />
              <span>Display mode</span>
            </DropDrawerSubTrigger>
            <DropDrawerSubContent>
              <DropDrawerGroup>
                <DropDrawerItem
                  aria-checked={mounted && theme === "light"}
                  icon={
                    mounted && theme === "light" ? (
                      <Check aria-hidden="true" />
                    ) : undefined
                  }
                  onClick={() => setTheme("light")}
                >
                  <Sun aria-hidden="true" />
                  <span>Light</span>
                </DropDrawerItem>
                <DropDrawerItem
                  aria-checked={mounted && theme === "dark"}
                  icon={
                    mounted && theme === "dark" ? (
                      <Check aria-hidden="true" />
                    ) : undefined
                  }
                  onClick={() => setTheme("dark")}
                >
                  <Moon aria-hidden="true" />
                  <span>Dark</span>
                </DropDrawerItem>
                <DropDrawerItem
                  aria-checked={mounted && theme === "system"}
                  icon={
                    mounted && theme === "system" ? (
                      <Check aria-hidden="true" />
                    ) : undefined
                  }
                  onClick={() => setTheme("system")}
                >
                  <Laptop aria-hidden="true" />
                  <span>System</span>
                </DropDrawerItem>
              </DropDrawerGroup>
            </DropDrawerSubContent>
          </DropDrawerSub>
        </DropDrawerGroup>
      </DropDrawerContent>
    </DropDrawer>
  )
}

function subscribeToMount() {
  return () => undefined
}

function getClientMountSnapshot() {
  return true
}

function getServerMountSnapshot() {
  return false
}

export default Index
