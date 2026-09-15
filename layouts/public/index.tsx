import type { ReactNode } from "react"

import { SidebarProvider } from "@/components/ui/sidebar"

import Header from "./header"
import Aside from "./aside"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return (
    <SidebarProvider
      mobileBreakpoint={1024}
      keyboardShortcut={null}
      className="min-h-screen pt-14"
      lang="en"
      dir="ltr"
    >
      <Header />
      <Aside />
      <main
        id="public-main"
        tabIndex={-1}
        className="min-w-0 flex-1 scroll-mt-14 p-4 pb-8 outline-none sm:p-6"
      >
        {children}
      </main>
    </SidebarProvider>
  )
}

export default Index
