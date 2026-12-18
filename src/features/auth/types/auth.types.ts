export const ROLE_CODES = [
  'PLAYER',
  'TURF_OWNER',
  'TURF_HANDLER',
  'SUPER_ADMIN',
] as const

export type RoleCode = (typeof ROLE_CODES)[number]

export const ROLE_LABELS: Record<RoleCode, string> = {
  PLAYER: 'Player',
  TURF_OWNER: 'Turf Owner',
  TURF_HANDLER: 'Turf Handler',
  SUPER_ADMIN: 'Super Admin',
}

export function isRoleCode(value: string): value is RoleCode {
  return (ROLE_CODES as readonly string[]).includes(value)
}

export function toRoleCode(value: string | null | undefined): RoleCode {
  return value && isRoleCode(value) ? value : 'PLAYER'
}

export interface AuthUser {
  userId: string
  fullName?: string
  email?: string | null
  phoneNumber?: string
  city?: string
  roleCode: RoleCode
}

export interface AuthSession {
  accessToken?: string
  expiresAt: string
  user: AuthUser
  isNewUser: boolean
}

export interface OtpChallenge {
  phoneNumber: string
  expiresInSeconds: number
  retryAfterSeconds: number
}

export interface VerifyOtpResult {
  message: string
  session: AuthSession | null
}

export interface GoogleLinkRequired {
  challengeId: string
  message: string
}

export interface GoogleLoginResult {
  session?: AuthSession
  linkRequired?: GoogleLinkRequired
}

export interface OnboardingProfile {
  fullName: string
  city: string
}

export interface Registration extends OnboardingProfile {
  username: string
  password: string
  phoneNumber: string
}

export interface AuthGateway {
  register(input: Registration): Promise<void>
  startLogin(username: string, password: string): Promise<string>
  sendOtp(phoneNumber: string): Promise<OtpChallenge>
  verifyOtp(phoneNumber: string, otp: string): Promise<VerifyOtpResult>
  loginWithGoogle(idToken: string): Promise<GoogleLoginResult>
  getCurrentUser(accessToken?: string): Promise<AuthUser>
  completeOnboarding(
    profile: OnboardingProfile,
    accessToken?: string,
  ): Promise<AuthSession>
  logout(): Promise<void>
}
