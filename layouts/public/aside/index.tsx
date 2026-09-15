"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  Compass,
  Gamepad2,
  Home,
  UsersRound,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

const navigation = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/jobs", label: "Jobs", icon: BriefcaseBusiness },
  { href: "/community", label: "Community", icon: UsersRound },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/saved", label: "Saved", icon: Bookmark },
]

const Index = () => {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  return (
    <Sidebar
      role="navigation"
      aria-label="Main navigation"
      className="top-14 h-[calc(100svh-3.5rem)]"
    >
      <SidebarContent className="bg-background">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="flex flex-col gap-1">
              {navigation.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    render={
                      <Link
                        href={href}
                        aria-current={pathname === href ? "page" : undefined}
                        onClick={handleNavigate}
                      />
                    }
                    isActive={pathname === href}
                    className="px-5"
                    size="lg"
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

export default Index
