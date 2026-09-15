import type { ReactNode } from "react"

import Layout from "layouts/account"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return <Layout>{children}</Layout>
}

export default Index
