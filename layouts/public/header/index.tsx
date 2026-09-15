import { SidebarTrigger } from "@/components/ui/sidebar"

import Logo from "./logo"
import Create from "./create"
import Notification from "./notification"
import Search from "./search"
import User from "./user"

const Index = () => {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b bg-background px-3 sm:px-5 lg:px-7">
      <div className="flex w-full min-w-0 items-center gap-2 sm:gap-3">
        <SidebarTrigger
          className="lg:hidden"
          aria-label="Navigatsiya menyusini ochish"
        />
        <Logo />
        <Search />
        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <Create />
          <Notification />
          <User />
        </div>
      </div>
    </header>
  )
}

export default Index
