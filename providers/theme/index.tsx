"use client"

import * as React from "react"
import { useHotkeys } from "@tanstack/react-hotkeys"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"

const Index = ({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) => {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      <ThemeHotkey />
      {children}
    </NextThemesProvider>
  )
}

function ThemeHotkey() {
  const { resolvedTheme, setTheme } = useTheme()

  function toggleTheme(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.target instanceof HTMLInputElement
    ) {
      return
    }

    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  useHotkeys(
    [
      { hotkey: "D", callback: toggleTheme },
      { hotkey: "Shift+D", callback: toggleTheme },
    ],
    {
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false,
      target: typeof window === "undefined" ? undefined : window,
    }
  )

  return null
}

export default Index
