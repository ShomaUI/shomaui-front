"use client"

import * as React from "react"
import Link from "next/link"
import { Check, Ellipsis, Laptop, LogIn, Moon, Sun } from "lucide-react"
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
            className="size-9 rounded-full"
            aria-label="Profil"
          >
            <Ellipsis />
          </Button>
        }
      />
      <DropDrawerContent className="min-w-44">
        <DropDrawerGroup>
          <DropDrawerItem render={<Link href="/sign-in" />}>
            <LogIn />
            <span>Log In/Sign up</span>
          </DropDrawerItem>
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
