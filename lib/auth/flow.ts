import { z } from "zod"
import type { ChallengeResponse } from "./types"

export type FlowKind = "sign-up" | "reset-password"
const flowSchema = z.object({
  kind: z.enum(["sign-up", "reset-password"]),
  challengeId: z.string().uuid(),
  phone: z.string().regex(/^\+998\d{9}$/),
  next: z.string(),
  codeExpiresAt: z.number().finite(),
  resendAt: z.number().finite(),
  flowExpiresAt: z.number().finite(),
})
export type AuthFlow = z.infer<typeof flowSchema>
const resetSchema = z.object({
  expiresAt: z.number().finite(),
  next: z.string(),
})
export type ResetGrant = z.infer<typeof resetSchema>
export const flowStorageEvent = "talimio-auth-flow"
const memory = new Map<string, string>()
const key = (kind: FlowKind | "reset-grant") => `talimio:${kind}`

export function safeReturnTo(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f]/.test(value)
  )
    return "/account"
  try {
    const url = new URL(value, "http://talimio.local")
    const path = decodeURIComponent(url.pathname)
    if (
      url.origin !== "http://talimio.local" ||
      (path !== "/account" && !path.startsWith("/account/"))
    )
      return "/account"
    return url.pathname + url.search + url.hash
  } catch {
    return "/account"
  }
}

export function authHref(path: string, next: string) {
  const destination = safeReturnTo(next)
  return destination === "/account"
    ? path
    : `${path}?next=${encodeURIComponent(destination)}`
}

export function readStoredFlow(kind: FlowKind | "reset-grant"): string | null {
  if (typeof window === "undefined") return null
  try {
    return sessionStorage.getItem(key(kind))
  } catch {
    return memory.get(key(kind)) ?? null
  }
}

function write(kind: FlowKind | "reset-grant", value: unknown) {
  if (typeof window === "undefined") return
  const serialized = value === null ? null : JSON.stringify(value)
  try {
    if (serialized === null) sessionStorage.removeItem(key(kind))
    else sessionStorage.setItem(key(kind), serialized)
  } catch {
    if (serialized === null) memory.delete(key(kind))
    else memory.set(key(kind), serialized)
  }
  window.dispatchEvent(new Event(flowStorageEvent))
}

export function parseFlow(value: string | null): AuthFlow | null {
  try {
    const parsed = flowSchema.safeParse(JSON.parse(value ?? "null"))
    return parsed.success
      ? { ...parsed.data, next: safeReturnTo(parsed.data.next) }
      : null
  } catch {
    return null
  }
}

export function parseResetGrant(value: string | null): ResetGrant | null {
  try {
    const parsed = resetSchema.safeParse(JSON.parse(value ?? "null"))
    return parsed.success
      ? { ...parsed.data, next: safeReturnTo(parsed.data.next) }
      : null
  } catch {
    return null
  }
}

export function startFlow(
  kind: FlowKind,
  phone: string,
  response: ChallengeResponse,
  next: string,
  now = Date.now()
) {
  const flow: AuthFlow = {
    kind,
    phone,
    challengeId: response.challengeId,
    next: safeReturnTo(next),
    codeExpiresAt: now + response.expiresIn * 1000,
    resendAt: now + response.resendAfter * 1000,
    flowExpiresAt: now + 30 * 60_000,
  }
  write(kind, flow)
  return flow
}

export function updateFlow(
  flow: AuthFlow,
  response: ChallengeResponse,
  now = Date.now()
) {
  const updated = {
    ...flow,
    challengeId: response.challengeId,
    codeExpiresAt: now + response.expiresIn * 1000,
    resendAt: now + response.resendAfter * 1000,
  }
  write(flow.kind, updated)
  return updated
}

export function delayResend(flow: AuthFlow, seconds: number) {
  write(flow.kind, { ...flow, resendAt: Date.now() + seconds * 1000 })
}
export function clearFlow(kind: FlowKind) {
  write(kind, null)
}
export function saveResetGrant(expiresIn: number, next: string) {
  write("reset-grant", {
    expiresAt: Date.now() + expiresIn * 1000,
    next: safeReturnTo(next),
  })
}
export function clearResetGrant() {
  write("reset-grant", null)
}
export function clearAuthFlows() {
  clearFlow("sign-up")
  clearFlow("reset-password")
  clearResetGrant()
}
