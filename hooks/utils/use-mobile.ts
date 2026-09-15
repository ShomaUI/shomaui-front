"use client"

import * as React from "react"

const MOBILE_BREAKPOINT = 768

function subscribe(query: string, onStoreChange: () => void) {
  const mediaQuery = window.matchMedia(query)
  mediaQuery.addEventListener("change", onStoreChange)
  return () => mediaQuery.removeEventListener("change", onStoreChange)
}

function getSnapshot(query: string) {
  return window.matchMedia(query).matches
}

function getServerSnapshot() {
  return false
}

export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  const query = "(max-width: " + (breakpoint - 1) + "px)"
  const subscribeToQuery = React.useCallback(
    (onStoreChange: () => void) => subscribe(query, onStoreChange),
    [query]
  )
  const getQuerySnapshot = React.useCallback(() => getSnapshot(query), [query])

  return React.useSyncExternalStore(
    subscribeToQuery,
    getQuerySnapshot,
    getServerSnapshot
  )
}
