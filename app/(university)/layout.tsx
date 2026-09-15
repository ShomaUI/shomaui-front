import type { ReactNode } from "react"

import Layout from "layouts/university"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return <Layout>{children}</Layout>
}

export default Index
