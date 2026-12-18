import { apiRequest, ApiError } from '../../../api/httpClient'
import { toRoleCode } from '../types/auth.types'
import type {
  AuthGateway,
  AuthSession,
  AuthUser,
  GoogleLinkRequired,
  GoogleLoginResult,
  OnboardingProfile,
  OtpChallenge,
  Registration,
  VerifyOtpResult,
} from '../types/auth.types'

const SESSION_LIFETIME_MS = 15 * 60 * 1000
const DEFAULT_GOOGLE_LINK_MESSAGE =
  'This Google email belongs to an existing account. Sign in with your username and phone OTP to link Google.'

interface PendingGoogleLink {
  idToken: string
  challengeId: string
}

function getGoogleLinkRequired(error: unknown): GoogleLinkRequired | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  if (!error.details || typeof error.details !== 'object') return null

  const details = error.details as Record<string, unknown>
  if (
    details.code !== 'google_link_required' ||
    typeof details.challengeId !== 'string' ||
    !details.challengeId.trim()
  ) {
    return null
  }

  return {
    challengeId: details.challengeId,
    message:
      typeof details.message === 'string' && details.message.trim()
        ? details.message
        : DEFAULT_GOOGLE_LINK_MESSAGE,
  }
}

interface OtpApiResponse {
  success: boolean
  message: string
  expiresInSeconds?: number | null
  retryAfterSeconds?: number | null
}

interface ProfileApiResponse {
  userId: string
  fullName?: string | null
  email?: string | null
  role?: string | null
  roleCode?: string | null
  city?: string | null
  isNewUser?: boolean
}

function mapUser(response: ProfileApiResponse): AuthUser {
  if (!response.userId || !(response.roleCode ?? response.role)) {
    throw new ApiError('The server returned an invalid profile.', 502)
  }

  return {
    userId: response.userId,
    fullName: response.fullName ?? undefined,
    email: response.email ?? null,
    city: response.city ?? undefined,
    roleCode: toRoleCode(response.roleCode ?? response.role),
  }
}

function mapProfileSession(
  response: ProfileApiResponse,
  phoneNumber?: string,
): AuthSession {
  const user = mapUser(response)
  return {
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS).toISOString(),
    isNewUser: response.isNewUser ?? !(response.city ?? '').trim(),
    user: {
      ...user,
      phoneNumber: phoneNumber ?? user.phoneNumber,
    },
  }
}

export class HttpAuthGateway implements AuthGateway {
  private challengeId?: string
  private pendingGoogleLink?: PendingGoogleLink

  async register(input: Registration): Promise<void> {
    this.challengeId = undefined
    this.pendingGoogleLink = undefined
    const result = await apiRequest<{ challengeId: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: input,
      },
    )
    if (typeof result?.challengeId !== 'string' || !result.challengeId.trim()) {
      throw new ApiError('Unable to start registration.', 502)
    }
    this.challengeId = result.challengeId
  }

  async startLogin(username: string, password: string): Promise<string> {
    this.challengeId = undefined
    try {
      const result = await apiRequest<{ challengeId: string }>(
        '/api/auth/password',
        {
          method: 'POST',
          body: { username, password },
        },
      )
      if (
        typeof result?.challengeId !== 'string' ||
        !result.challengeId.trim()
      ) {
        throw new ApiError('Unable to start phone verification.', 502)
      }
      this.challengeId = result.challengeId
      return username
    } catch (error) {
      if (error instanceof ApiError && [404, 405, 501].includes(error.status)) {
        throw new ApiError(
          'Password sign-in is not available yet.',
          error.status,
        )
      }
      throw error
    }
  }

  private loginReference() {
    if (!this.challengeId) throw new ApiError('Sign in again to continue.', 401)
    return this.challengeId
  }

  async sendOtp(phoneNumber: string): Promise<OtpChallenge> {
    const response = await apiRequest<OtpApiResponse>('/api/auth/otp/send', {
      method: 'POST',
      body: { challengeId: this.loginReference(), phoneNumber },
    })

    if (!response.success) {
      throw new ApiError(
        response.message || 'Unable to send OTP.',
        400,
        response,
        response.retryAfterSeconds ?? undefined,
      )
    }

    return {
      phoneNumber,
      expiresInSeconds: response.expiresInSeconds ?? 300,
      retryAfterSeconds: response.retryAfterSeconds ?? 60,
    }
  }

  async verifyOtp(phoneNumber: string, otp: string): Promise<VerifyOtpResult> {
    const response = await apiRequest<ProfileApiResponse>(
      '/api/auth/otp/verify',
      {
        method: 'POST',
        body: { challengeId: this.loginReference(), phoneNumber, otp },
      },
    )

    this.challengeId = undefined
    if (this.pendingGoogleLink) {
      const pendingLink = this.pendingGoogleLink
      this.pendingGoogleLink = undefined
      const linked = await apiRequest<ProfileApiResponse>(
        '/api/auth/link/google',
        {
          method: 'POST',
          body: {
            idToken: pendingLink.idToken,
            challengeId: pendingLink.challengeId,
          },
        },
      )
      return {
        message: 'Google account linked successfully.',
        session: mapProfileSession(linked, phoneNumber),
      }
    }

    return {
      message: 'OTP verified successfully.',
      session: mapProfileSession(response, phoneNumber),
    }
  }

  async loginWithGoogle(idToken: string): Promise<GoogleLoginResult> {
    this.pendingGoogleLink = undefined
    try {
      const response = await apiRequest<ProfileApiResponse>(
        '/api/auth/google',
        {
          method: 'POST',
          body: { idToken },
        },
      )

      return { session: mapProfileSession(response) }
    } catch (error) {
      const linkRequired = getGoogleLinkRequired(error)
      if (linkRequired) {
        this.pendingGoogleLink = {
          idToken,
          challengeId: linkRequired.challengeId,
        }
        return { linkRequired }
      }
      throw error
    }
  }

  async getCurrentUser(): Promise<AuthUser> {
    const response = await apiRequest<ProfileApiResponse>('/api/auth/me')
    return mapUser(response)
  }

  async completeOnboarding(profile: OnboardingProfile): Promise<AuthSession> {
    const response = await apiRequest<ProfileApiResponse>('/api/auth/profile', {
      method: 'PUT',
      body: profile,
    })
    return mapProfileSession(response)
  }

  async logout(): Promise<void> {
    this.challengeId = undefined
    this.pendingGoogleLink = undefined
    await apiRequest<void>('/api/auth/logout', { method: 'POST' })
  }
}
