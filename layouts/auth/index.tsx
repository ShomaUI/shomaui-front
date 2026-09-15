import type { ReactNode } from "react"

import Header from "./header"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <Header />
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}

export default Index
