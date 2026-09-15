import { beforeEach, describe, expect, it } from "vitest"
import {
  authHref,
  clearAuthFlows,
  clearFlow,
  parseFlow,
  parseResetGrant,
  readStoredFlow,
  safeReturnTo,
  saveResetGrant,
  startFlow,
  updateFlow,
  delayResend,
} from "@/lib/auth/flow"

const challenge = {
  accepted: true,
  challengeId: "bda99a95-f081-4ec3-9e8f-72a4d23eaf35",
  expiresIn: 300,
  resendAfter: 60,
}

describe("auth navigation and persisted flows", () => {
  beforeEach(() => sessionStorage.clear())

  it("only returns local account destinations", () => {
    expect(safeReturnTo("/account/courses?page=2")).toBe(
      "/account/courses?page=2"
    )
    for (const unsafe of [
      "https://evil.test",
      "//evil.test/account",
      "/\\evil.test",
      "/admin",
      "/accounting",
      "/account/../sign-in",
      "/account/%2e%2e/admin",
      "/account\n",
    ]) {
      expect(safeReturnTo(unsafe)).toBe("/account")
    }
    expect(authHref("/sign-in", "/account/courses?page=2")).toBe(
      "/sign-in?next=%2Faccount%2Fcourses%3Fpage%3D2"
    )
  })

  it("restores challenge metadata without restarting clocks or storing credentials", () => {
    const flow = startFlow(
      "sign-up",
      "+998901234567",
      challenge,
      "/account/courses",
      1000
    )
    const serialized = readStoredFlow("sign-up")!
    expect(parseFlow(serialized)).toEqual(flow)
    expect(flow.codeExpiresAt).toBe(301000)
    expect(flow.resendAt).toBe(61000)
    expect(Object.keys(JSON.parse(serialized)).sort()).toEqual(
      [
        "kind",
        "phone",
        "challengeId",
        "next",
        "codeExpiresAt",
        "resendAt",
        "flowExpiresAt",
      ].sort()
    )
    const resent = updateFlow(flow, { ...challenge, expiresIn: 120 }, 121000)
    expect(resent.codeExpiresAt).toBe(241000)
    expect(resent.flowExpiresAt).toBe(flow.flowExpiresAt)
    expect(parseFlow(readStoredFlow("sign-up"))).toEqual(resent)
  })

  it("persists a server rate limit across reload and keeps recovery separate", () => {
    const flow = startFlow("sign-up", "+998901234567", challenge, "/account")
    startFlow("reset-password", "+998901234568", challenge, "/account")
    delayResend(flow, 120)
    expect(
      parseFlow(readStoredFlow("sign-up"))!.resendAt
    ).toBeGreaterThanOrEqual(Date.now() + 119000)
    clearFlow("sign-up")
    expect(readStoredFlow("sign-up")).toBeNull()
    expect(readStoredFlow("reset-password")).not.toBeNull()
    saveResetGrant(600, "/account")
    expect(
      parseResetGrant(readStoredFlow("reset-grant"))!.expiresAt
    ).toBeGreaterThan(Date.now())
    clearAuthFlows()
    expect(readStoredFlow("reset-grant")).toBeNull()
    expect(readStoredFlow("reset-password")).toBeNull()
  })

  it("rejects corrupt or incomplete persisted state", () => {
    for (const value of [null, "not-json", "{}", '{"challengeId":"invalid"}'])
      expect(parseFlow(value)).toBeNull()
    expect(parseResetGrant('{"expiresAt":"tomorrow"}')).toBeNull()
  })
})
