"use client"

import Image from "next/image"
import Link from "next/link"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

const Header = () => {
  const { setTheme } = useTheme()

  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4 py-4 sm:px-6">
      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-lg outline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Talimio home"
      >
        <Image
          src="/logo-256.png"
          alt="Talimio logo"
          width={36}
          height={36}
          className="size-9 rounded-lg object-contain"
        />
        <span className="text-base font-semibold tracking-tight">Talimio</span>
      </Link>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Toggle color theme"
        onClick={() =>
          setTheme(
            document.documentElement.classList.contains("dark")
              ? "light"
              : "dark"
          )
        }
      >
        <Sun className="hidden dark:block" aria-hidden="true" />
        <Moon className="dark:hidden" aria-hidden="true" />
      </Button>
    </header>
  )
}

export default Header
