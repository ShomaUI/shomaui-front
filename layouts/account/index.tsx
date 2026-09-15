import type { ReactNode } from "react"
import { AuthGuard } from "@/components/auth/auth-guard"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return <AuthGuard>{children}</AuthGuard>
}

export default Index
