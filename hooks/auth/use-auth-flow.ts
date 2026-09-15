"use client"

import { useMemo, useSyncExternalStore, useState, useEffect } from "react"
import {
  flowStorageEvent,
  readStoredFlow,
  parseFlow,
  parseResetGrant,
  type FlowKind,
} from "@/lib/auth/flow"

function subscribe(listener: () => void) {
  window.addEventListener(flowStorageEvent, listener)
  window.addEventListener("storage", listener)
  return () => {
    window.removeEventListener(flowStorageEvent, listener)
    window.removeEventListener("storage", listener)
  }
}
const serverSnapshot = () => null
const mountedSnapshot = () => true
const serverMountedSnapshot = () => false

export function useStoredAuthFlow(kind: FlowKind | "reset-grant") {
  const value = useSyncExternalStore(
    subscribe,
    () => readStoredFlow(kind),
    serverSnapshot
  )
  const ready = useSyncExternalStore(
    subscribe,
    mountedSnapshot,
    serverMountedSnapshot
  )
  return { value, ready }
}

export function useAuthFlow(kind: FlowKind) {
  const { value, ready } = useStoredAuthFlow(kind)
  const flow = useMemo(() => parseFlow(value), [value])
  return { flow: flow?.kind === kind ? flow : null, ready }
}

export function useResetGrant() {
  const { value, ready } = useStoredAuthFlow("reset-grant")
  return { grant: useMemo(() => parseResetGrant(value), [value]), ready }
}

export function useAuthClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = setInterval(update, 1000)
    window.addEventListener(flowStorageEvent, update)
    return () => {
      clearInterval(timer)
      window.removeEventListener(flowStorageEvent, update)
    }
  }, [])
  return now
}

export const secondsRemaining = (deadline: number, now: number) =>
  Math.max(0, Math.ceil((deadline - now) / 1000))
