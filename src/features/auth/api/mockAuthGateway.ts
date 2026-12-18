import { ApiError } from '../../../api/httpClient'
import type {
  AuthGateway,
  AuthSession,
  AuthUser,
  GoogleLoginResult,
  OnboardingProfile,
  OtpChallenge,
  Registration,
  VerifyOtpResult,
} from '../types/auth.types'

interface MockAuthGatewayOptions {
  otpCode?: string
  resendCooldownSeconds?: number
  knownPhones?: string[]
  sessions?: AuthSession[]
}

interface PendingOtp {
  code: string
  expiresAt: number
}

function phoneKey(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '')
  return digits.length === 10 ? `91${digits}` : digits
}

export class MockAuthGateway implements AuthGateway {
  private readonly otpCode: string
  private readonly resendCooldownSeconds: number
  private readonly users = new Map<string, AuthUser>()
  private readonly sessions = new Map<string, AuthSession>()
  private currentSession?: AuthSession
  private readonly pendingOtps = new Map<string, PendingOtp>()
  private sequence = 0
  private loginStarted = false
  private pendingRegistration?: Registration

  async register(input: Registration): Promise<void> {
    this.pendingOtps.clear()
    this.pendingRegistration = input
    this.loginStarted = true
  }

  async startLogin(username: string, password: string): Promise<string> {
    this.pendingOtps.clear()
    this.pendingRegistration = undefined
    this.loginStarted = username === 'demo' && password === 'demo1234'
    if (!this.loginStarted)
      throw new ApiError('Invalid username or password.', 401)
    return username
  }

  constructor(options: MockAuthGatewayOptions = {}) {
    this.otpCode = options.otpCode ?? '123456'
    this.resendCooldownSeconds = options.resendCooldownSeconds ?? 5

    for (const phoneNumber of options.knownPhones ?? []) {
      const key = phoneKey(phoneNumber)
      this.users.set(key, {
        userId: `mock-user-${key}`,
        fullName: 'Returning Player',
        phoneNumber,
        roleCode: 'PLAYER',
      })
    }

    for (const session of options.sessions ?? []) {
      if (session.accessToken) this.sessions.set(session.accessToken, session)
      this.currentSession = session
      const key =
        session.user.phoneNumber !== undefined
          ? phoneKey(session.user.phoneNumber)
          : session.user.userId
      this.users.set(key, session.user)
    }
  }

  async sendOtp(phoneNumber: string): Promise<OtpChallenge> {
    if (!this.loginStarted)
      throw new ApiError('Sign in again to continue.', 401)
    const key = phoneKey(phoneNumber)
    if (key.length < 8 || key.length > 15) {
      throw new ApiError('A valid phone number is required.', 400)
    }

    const expiresInSeconds = 300
    this.pendingOtps.set(key, {
      code: this.otpCode,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    })

    return {
      phoneNumber,
      expiresInSeconds,
      retryAfterSeconds: this.resendCooldownSeconds,
    }
  }

  async verifyOtp(phoneNumber: string, otp: string): Promise<VerifyOtpResult> {
    const key = phoneKey(phoneNumber)
    const pending = this.pendingOtps.get(key)

    if (!pending || pending.expiresAt <= Date.now()) {
      throw new ApiError('OTP expired or not found.', 400)
    }

    if (pending.code !== otp) {
      throw new ApiError('Invalid OTP.', 400)
    }

    this.loginStarted = false
    this.pendingOtps.clear()
    const registration =
      this.pendingRegistration &&
      phoneKey(this.pendingRegistration.phoneNumber) === key
        ? this.pendingRegistration
        : undefined
    this.pendingRegistration = undefined
    const existingUser = this.users.get(key)
    const isNewUser = !existingUser?.fullName && !registration
    const user =
      existingUser ??
      ({
        userId: `mock-user-${key}`,
        fullName: registration?.fullName,
        city: registration?.city,
        phoneNumber,
        roleCode: 'PLAYER',
      } satisfies AuthUser)

    this.users.set(key, user)
    this.sequence += 1

    const session: AuthSession = {
      accessToken: `mock-token-${key}-${this.sequence}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      isNewUser,
    }

    if (session.accessToken) this.sessions.set(session.accessToken, session)
    this.currentSession = session

    return {
      message: 'OTP verified successfully.',
      session,
    }
  }

  async loginWithGoogle(idToken: string): Promise<GoogleLoginResult> {
    if (!idToken.trim()) {
      throw new ApiError('Google token is required.', 401)
    }

    this.sequence += 1
    const user: AuthUser = {
      userId: 'mock-google-user',
      fullName: 'Google Player',
      email: 'player@example.com',
      roleCode: 'PLAYER',
    }
    this.users.set('google-demo', user)

    const session: AuthSession = {
      accessToken: `mock-google-token-${this.sequence}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      isNewUser: false,
    }
    if (session.accessToken) this.sessions.set(session.accessToken, session)
    this.currentSession = session

    return { session }
  }

  async getCurrentUser(accessToken?: string): Promise<AuthUser> {
    const session = accessToken
      ? this.sessions.get(accessToken)
      : this.currentSession
    if (!session) {
      throw new ApiError('Session expired or invalid.', 401)
    }
    return session.user
  }

  async completeOnboarding(
    profile: OnboardingProfile,
    accessToken?: string,
  ): Promise<AuthSession> {
    const session = accessToken
      ? this.sessions.get(accessToken)
      : this.currentSession
    if (!session) {
      throw new ApiError('Session expired or invalid.', 401)
    }

    const updatedUser: AuthUser = {
      ...session.user,
      fullName: profile.fullName.trim(),
      city: profile.city.trim(),
    }
    const updatedSession: AuthSession = {
      ...session,
      user: updatedUser,
      isNewUser: false,
    }

    if (accessToken) this.sessions.set(accessToken, updatedSession)
    this.currentSession = updatedSession
    if (updatedUser.phoneNumber) {
      this.users.set(phoneKey(updatedUser.phoneNumber), updatedUser)
    }

    return updatedSession
  }

  async logout(): Promise<void> {
    this.sessions.clear()
    this.currentSession = undefined
    this.loginStarted = false
    this.pendingOtps.clear()
    this.pendingRegistration = undefined
  }
}
