"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useIsMobile } from "@/hooks/utils/use-mobile"
import { cn } from "@/lib/utils"

type DropDrawerRootProps = {
  children?: React.ReactNode
  defaultOpen?: boolean
  disabled?: boolean
  modal?: boolean
  onOpenChange?: (open: boolean) => void
  open?: boolean
}

type DropDrawerTriggerProps = {
  "aria-label"?: string
  children?: React.ReactNode
  className?: string
  disabled?: boolean
  render?: React.ReactElement
}

type DropDrawerContentProps = {
  align?: "start" | "center" | "end"
  children?: React.ReactNode
  className?: string
  sideOffset?: number
}

type DropDrawerItemProps = Omit<
  React.HTMLAttributes<HTMLElement>,
  "children" | "className" | "onClick"
> & {
  children?: React.ReactNode
  className?: string
  closeOnClick?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  inset?: boolean
  onClick?: React.MouseEventHandler<HTMLElement>
  onSelect?: (event: Event) => void
  render?: React.ReactElement
  variant?: "default" | "destructive"
}

type DropDrawerSubTriggerProps = {
  children?: React.ReactNode
  className?: string
  "data-parent-submenu-id"?: string
  "data-submenu-id"?: string
  disabled?: boolean
  icon?: React.ReactNode
  inset?: boolean
  onClick?: React.MouseEventHandler<HTMLElement>
  title?: string
}

type DropDrawerSubProps = {
  children?: React.ReactNode
  id?: string
}

type DropDrawerSubContentProps = {
  children?: React.ReactNode
  className?: string
  sideOffset?: number
}

type SubmenuContextType = {
  activeSubmenu: string | null
  navigateToSubmenu: (id: string, title: string) => void
}

const DropDrawerContext = React.createContext<{ isMobile: boolean } | null>(
  null
)

const SubmenuContext = React.createContext<SubmenuContextType | null>(null)

let submenuIdCounter = 0

function useDropDrawerContext() {
  const context = React.useContext(DropDrawerContext)

  if (!context) {
    throw new Error(
      "DropDrawer components cannot be rendered outside the DropDrawer context"
    )
  }

  return context
}

function normalizeSubmenus(
  nodes: React.ReactNode,
  path = "0"
): React.ReactNode {
  return React.Children.map(nodes, (node, index) => {
    if (!React.isValidElement(node)) return node

    const props = node.props as {
      children?: React.ReactNode
      id?: string
    }
    const nextPath = path + "-" + index

    if (node.type === DropDrawerSub) {
      return React.cloneElement(node, {
        id: props.id || "submenu-" + nextPath,
        children: normalizeSubmenus(props.children, nextPath),
      } as Record<string, unknown>)
    }

    if (props.children) {
      return React.cloneElement(node, {
        children: normalizeSubmenus(props.children, nextPath),
      } as Record<string, unknown>)
    }

    return node
  })
}

function DropDrawer({
  children,
  defaultOpen,
  disabled,
  modal,
  onOpenChange,
  open,
}: DropDrawerRootProps) {
  const isMobile = useIsMobile()

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => onOpenChange?.(nextOpen),
    [onOpenChange]
  )

  return (
    <DropDrawerContext.Provider value={{ isMobile }}>
      {isMobile ? (
        <Drawer
          defaultOpen={defaultOpen}
          modal={modal}
          onOpenChange={handleOpenChange}
          open={open}
        >
          {children}
        </Drawer>
      ) : (
        <DropdownMenu
          defaultOpen={defaultOpen}
          disabled={disabled}
          modal={modal}
          onOpenChange={handleOpenChange}
          open={open}
        >
          {children}
        </DropdownMenu>
      )}
    </DropDrawerContext.Provider>
  )
}

function DropDrawerTrigger({
  "aria-label": ariaLabel,
  children,
  className,
  disabled,
  render,
}: DropDrawerTriggerProps) {
  const { isMobile } = useDropDrawerContext()
  const triggerProps = {
    "aria-label": ariaLabel,
    className,
    disabled,
    render,
  }

  return isMobile ? (
    <DrawerTrigger data-slot="drop-drawer-trigger" {...triggerProps}>
      {children}
    </DrawerTrigger>
  ) : (
    <DropdownMenuTrigger data-slot="drop-drawer-trigger" {...triggerProps}>
      {children}
    </DropdownMenuTrigger>
  )
}

function DropDrawerContent({
  align = "end",
  children,
  className,
  sideOffset = 4,
}: DropDrawerContentProps) {
  const { isMobile } = useDropDrawerContext()
  const normalizedChildren = React.useMemo(
    () => normalizeSubmenus(children),
    [children]
  )
  const [activeSubmenu, setActiveSubmenu] = React.useState<string | null>(null)
  const [submenuTitle, setSubmenuTitle] = React.useState<string | null>(null)
  const [submenuStack, setSubmenuStack] = React.useState<
    { id: string; title: string }[]
  >([])
  const [animationDirection, setAnimationDirection] = React.useState<
    "forward" | "backward"
  >("forward")

  const navigateToSubmenu = React.useCallback((id: string, title: string) => {
    setAnimationDirection("forward")
    setActiveSubmenu(id)
    setSubmenuTitle(title)
    setSubmenuStack((previous) => [...previous, { id, title }])
  }, [])

  const goBack = React.useCallback(() => {
    setAnimationDirection("backward")

    if (submenuStack.length <= 1) {
      setActiveSubmenu(null)
      setSubmenuTitle(null)
      setSubmenuStack([])
      return
    }

    const nextStack = submenuStack.slice(0, -1)
    const previousSubmenu = nextStack[nextStack.length - 1]
    setActiveSubmenu(previousSubmenu.id)
    setSubmenuTitle(previousSubmenu.title)
    setSubmenuStack(nextStack)
  }, [submenuStack])

  const extractSubmenuContent = React.useCallback(
    (nodes: React.ReactNode, targetId: string): React.ReactNode[] => {
      const result: React.ReactNode[] = []

      const visit = (node: React.ReactNode) => {
        if (!React.isValidElement(node)) return

        const props = node.props as {
          children?: React.ReactNode
          id?: string
          "data-submenu-id"?: string
        }

        if (
          node.type === DropDrawerSub &&
          (props.id === targetId || props["data-submenu-id"] === targetId)
        ) {
          React.Children.forEach(props.children, (child) => {
            if (!React.isValidElement(child)) return
            if (child.type !== DropDrawerSubContent) return

            const subContentProps = child.props as {
              children?: React.ReactNode
            }
            React.Children.forEach(subContentProps.children, (contentChild) => {
              result.push(contentChild)
            })
          })
          return
        }

        React.Children.forEach(props.children, visit)
      }

      React.Children.forEach(nodes, visit)
      return result
    },
    []
  )

  const getSubmenuContent = React.useCallback(
    (id: string) => extractSubmenuContent(normalizedChildren, id),
    [extractSubmenuContent, normalizedChildren]
  )

  const variants = {
    enter: (direction: "forward" | "backward") => ({
      x: direction === "forward" ? "100%" : "-100%",
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (direction: "forward" | "backward") => ({
      x: direction === "forward" ? "-100%" : "100%",
      opacity: 0,
    }),
  }
  const transition = {
    duration: 0.3,
    ease: [0.25, 0.1, 0.25, 1] as const,
  }

  const submenuContextValue = React.useMemo(
    () => ({ activeSubmenu, navigateToSubmenu }),
    [activeSubmenu, navigateToSubmenu]
  )

  if (isMobile) {
    return (
      <SubmenuContext.Provider value={submenuContextValue}>
        <DrawerContent
          data-slot="drop-drawer-content"
          className={cn("max-h-[90vh]", className)}
        >
          <DrawerHeader className={activeSubmenu ? undefined : "sr-only"}>
            {activeSubmenu ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Orqaga"
                  onClick={goBack}
                >
                  <ChevronLeftIcon aria-hidden="true" />
                </Button>
                <DrawerTitle>{submenuTitle || "Submenu"}</DrawerTitle>
              </div>
            ) : (
              <DrawerTitle>Menu</DrawerTitle>
            )}
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto">
            <AnimatePresence
              initial={false}
              mode="wait"
              custom={animationDirection}
            >
              <motion.div
                key={activeSubmenu || "main"}
                custom={animationDirection}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={transition}
                className="flex w-full flex-col gap-1 py-6"
              >
                {activeSubmenu
                  ? getSubmenuContent(activeSubmenu)
                  : normalizedChildren}
              </motion.div>
            </AnimatePresence>
          </div>
        </DrawerContent>
      </SubmenuContext.Provider>
    )
  }

  return (
    <SubmenuContext.Provider value={submenuContextValue}>
      <DropdownMenuContent
        data-slot="drop-drawer-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "max-h-(--available-height) min-w-55 overflow-y-auto",
          className
        )}
      >
        {normalizedChildren}
      </DropdownMenuContent>
    </SubmenuContext.Provider>
  )
}

function DropDrawerItem({
  "aria-checked": ariaChecked,
  children,
  className,
  closeOnClick = true,
  disabled,
  icon,
  inset,
  onClick,
  onSelect,
  render,
  variant = "default",
  ...props
}: DropDrawerItemProps) {
  const { isMobile } = useDropDrawerContext()

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (disabled) return
      onClick?.(event)
      onSelect?.(event.nativeEvent)
    },
    [disabled, onClick, onSelect]
  )

  if (isMobile) {
    const itemContent = (
      <div
        data-slot="drop-drawer-item"
        data-variant={variant}
        data-inset={inset || undefined}
        data-disabled={disabled || undefined}
        aria-checked={ariaChecked}
        aria-disabled={disabled || undefined}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-sm outline-none",
          "focus-within:bg-accent focus-within:text-accent-foreground",
          variant === "destructive" && "text-destructive",
          inset && "ps-8",
          disabled && "pointer-events-none opacity-50",
          className
        )}
        onClick={handleClick}
        {...props}
      >
        <span className="flex min-w-0 items-center gap-2">{children}</span>
        {icon && <span className="ms-auto shrink-0">{icon}</span>}
      </div>
    )

    if (!closeOnClick) return itemContent

    return render ? (
      <DrawerClose nativeButton={false} render={render}>
        {itemContent}
      </DrawerClose>
    ) : (
      <DrawerClose>{itemContent}</DrawerClose>
    )
  }

  const desktopClick = (event: React.MouseEvent<HTMLElement>) => {
    handleClick(event)
  }

  return (
    <DropdownMenuItem
      data-slot="drop-drawer-item"
      data-variant={variant}
      data-inset={inset || undefined}
      aria-checked={ariaChecked}
      disabled={disabled}
      closeOnClick={closeOnClick}
      onClick={desktopClick}
      render={render}
      className={className}
      {...props}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
      {icon && <span className="ms-auto shrink-0">{icon}</span>}
    </DropdownMenuItem>
  )
}

function DropDrawerSeparator({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const { isMobile } = useDropDrawerContext()

  if (isMobile) {
    return (
      <div
        data-slot="drop-drawer-separator"
        role="separator"
        className={cn("my-1 h-px bg-border", className)}
        {...props}
      />
    )
  }

  return (
    <DropdownMenuSeparator
      data-slot="drop-drawer-separator"
      className={className}
      {...props}
    />
  )
}

function DropDrawerLabel({
  children,
  className,
  inset,
}: {
  children?: React.ReactNode
  className?: string
  inset?: boolean
}) {
  const { isMobile } = useDropDrawerContext()

  if (isMobile) {
    return (
      <DrawerHeader className="p-0">
        <DrawerTitle
          data-slot="drop-drawer-label"
          className={cn(
            "px-4 py-2 text-sm font-medium text-muted-foreground",
            className
          )}
        >
          {children}
        </DrawerTitle>
      </DrawerHeader>
    )
  }

  return (
    <DropdownMenuLabel
      data-slot="drop-drawer-label"
      inset={inset}
      className={className}
    >
      {children}
    </DropdownMenuLabel>
  )
}

function DropDrawerFooter({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const { isMobile } = useDropDrawerContext()

  if (isMobile) {
    return (
      <DrawerFooter
        data-slot="drop-drawer-footer"
        className={cn("p-4", className)}
        {...props}
      >
        {children}
      </DrawerFooter>
    )
  }

  return (
    <div
      data-slot="drop-drawer-footer"
      className={cn("p-2", className)}
      {...props}
    >
      {children}
    </div>
  )
}

function DropDrawerGroup({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  children?: React.ReactNode
}) {
  const { isMobile } = useDropDrawerContext()

  if (isMobile) {
    const childArray = React.Children.toArray(children).filter(
      (child) =>
        !(React.isValidElement(child) && child.type === DropDrawerSeparator)
    )
    const childrenWithSeparators = childArray.flatMap((child, index) =>
      index === childArray.length - 1
        ? [child]
        : [
            child,
            <div
              key={"drop-drawer-separator-" + index}
              aria-hidden="true"
              className="h-px bg-border"
            />,
          ]
    )

    return (
      <div
        data-drop-drawer-group
        data-slot="drop-drawer-group"
        role="group"
        className={cn(
          "mx-2 my-1 overflow-hidden rounded-xl bg-accent",
          className
        )}
        {...props}
      >
        {childrenWithSeparators}
      </div>
    )
  }

  return (
    <DropdownMenuGroup
      data-slot="drop-drawer-group"
      className={className}
      {...props}
    >
      {children}
    </DropdownMenuGroup>
  )
}

function DropDrawerSub({ children, id }: DropDrawerSubProps) {
  const { isMobile } = useDropDrawerContext()
  const [generatedId] = React.useState(() => "submenu-" + submenuIdCounter++)
  const submenuId = id || generatedId

  if (!isMobile) {
    return (
      <DropdownMenuSub data-slot="drop-drawer-sub">{children}</DropdownMenuSub>
    )
  }

  const processedChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child

    if (
      child.type === DropDrawerSubTrigger ||
      child.type === DropDrawerSubContent
    ) {
      return React.cloneElement(child, {
        "data-parent-submenu-id": submenuId,
        "data-submenu-id": submenuId,
      } as Record<string, unknown>)
    }

    return child
  })

  return (
    <div data-slot="drop-drawer-sub" data-submenu-id={submenuId}>
      {processedChildren}
    </div>
  )
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("")
  }
  if (React.isValidElement(node)) {
    return getNodeText((node.props as { children?: React.ReactNode }).children)
  }
  return ""
}

function DropDrawerSubTrigger({
  children,
  className,
  disabled,
  icon,
  inset,
  onClick,
  title,
  "data-parent-submenu-id": parentSubmenuId,
  "data-submenu-id": submenuId,
}: DropDrawerSubTriggerProps) {
  const { isMobile } = useDropDrawerContext()
  const submenuContext = React.useContext(SubmenuContext)

  if (!isMobile) {
    return (
      <DropdownMenuSubTrigger
        data-slot="drop-drawer-sub-trigger"
        data-inset={inset || undefined}
        data-parent-submenu-id={parentSubmenuId}
        data-submenu-id={submenuId}
        disabled={disabled}
        className={className}
      >
        {children}
      </DropdownMenuSubTrigger>
    )
  }

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return
    onClick?.(event as React.MouseEvent<HTMLElement>)

    const element = event.currentTarget
    const submenuId =
      element.getAttribute("data-submenu-id") ||
      element.getAttribute("data-parent-submenu-id")
    if (!submenuId) return

    const label = title || getNodeText(children).trim() || "Submenu"
    submenuContext?.navigateToSubmenu(submenuId, label)
  }

  return (
    <button
      type="button"
      data-slot="drop-drawer-sub-trigger"
      data-inset={inset || undefined}
      data-parent-submenu-id={parentSubmenuId}
      data-submenu-id={submenuId}
      disabled={disabled}
      className={cn(
        "flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-sm outline-none",
        "hover:bg-accent-foreground/5 focus-visible:bg-accent-foreground/5",
        inset && "ps-8",
        disabled && "pointer-events-none opacity-50",
        className
      )}
      onClick={handleClick}
    >
      <span className="flex min-w-0 items-center gap-2">{children}</span>
      {icon || <ChevronRightIcon aria-hidden="true" />}
    </button>
  )
}

function DropDrawerSubContent({
  children,
  className,
  sideOffset = 4,
}: DropDrawerSubContentProps) {
  const { isMobile } = useDropDrawerContext()

  if (isMobile) return null

  return (
    <DropdownMenuSubContent
      data-slot="drop-drawer-sub-content"
      sideOffset={sideOffset}
      className={className}
    >
      {children}
    </DropdownMenuSubContent>
  )
}

export {
  DropDrawer,
  DropDrawerContent,
  DropDrawerFooter,
  DropDrawerGroup,
  DropDrawerItem,
  DropDrawerLabel,
  DropDrawerSeparator,
  DropDrawerSub,
  DropDrawerSubContent,
  DropDrawerSubTrigger,
  DropDrawerTrigger,
}
