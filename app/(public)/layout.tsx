import type { ReactNode } from "react"

import Layout from "layouts/public"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return <Layout>{children}</Layout>
}

export default Index
