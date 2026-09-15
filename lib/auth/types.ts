export type AuthUser = {
  id: string
  phone: string
  phoneVerifiedAt: string
  createdAt: string
}

export type Credentials = { phone: string; password: string }
export type Verification = { challengeId: string; code: string }
export type LoginResponse = { user: AuthUser; csrfToken: string }
export type MeResponse = { user: AuthUser }
export type ChallengeResponse = {
  accepted: boolean
  challengeId: string
  expiresIn: number
  resendAfter: number
}
export type ResetVerificationResponse = { verified: boolean; expiresIn: number }
export type ApiErrorBody = {
  statusCode: number
  code: string
  message: string
  fieldErrors?: Record<string, string[]>
}

export type SessionEvent = {
  type: "signed-in" | "signed-out" | "reset" | "expired" | "changed"
  user?: AuthUser | null
}
