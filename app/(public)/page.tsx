import type { Metadata } from "next"
import Placeholder from "./placeholder"

export const metadata: Metadata = {
  title: "Talimio",
  description: "Talimio public platformasi tayyorlanmoqda.",
}

const Index = () => (
  <Placeholder
    title="Talimio"
    description="Public platforma tayyorlanmoqda."
  />
)

export default Index
