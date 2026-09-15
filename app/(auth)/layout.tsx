import { Suspense, type ReactNode } from "react"
import { AuthEntry } from "@/components/auth/auth-entry"

import Layout from "layouts/auth"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return (
    <Layout>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <AuthEntry>{children}</AuthEntry>
      </Suspense>
    </Layout>
  )
}

export default Index
