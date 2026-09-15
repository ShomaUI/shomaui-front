import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

const Index = () => {
  return (
    <Button
      render={<Link href="/account" />}
      nativeButton={false}
      variant="ghost"
      className="h-9 rounded-full px-2 sm:px-3"
      aria-label="Yaratish"
    >
      <Plus data-icon="inline-start" aria-hidden="true" />
      <span className="hidden sm:inline">Yaratish</span>
    </Button>
  )
}

export default Index
