import Image from "next/image"
import { Search as SearchIcon } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

const Index = () => {
  return (
    <form
      action="/explore"
      method="get"
      role="search"
      className="mx-auto w-20 min-w-0 sm:w-full sm:max-w-2xl sm:min-w-48"
    >
      <label htmlFor="public-search" className="sr-only">
        Talimio bo‘ylab qidirish
      </label>
      <InputGroup className="h-10 rounded-full border-border/60 bg-muted px-1 shadow-none">
        <InputGroupAddon align="inline-start" className="shrink-0 ps-1">
          <Image
            src="/logo-256.png"
            alt=""
            width={26}
            height={26}
            className="rounded-full"
          />
        </InputGroupAddon>
        <InputGroupInput
          id="public-search"
          name="q"
          type="search"
          placeholder="Talimio bo‘ylab qidirish"
          className="hidden h-9 min-w-0 text-base placeholder:text-center placeholder:text-muted-foreground sm:flex"
        />
        <InputGroupAddon align="inline-end" className="shrink-0 pe-1">
          <InputGroupButton
            type="submit"
            size="icon-sm"
            className="rounded-full"
            aria-label="Qidirish"
          >
            <SearchIcon aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  )
}

export default Index
