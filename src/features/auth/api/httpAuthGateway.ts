import { apiRequest, ApiError } from '../../../api/httpClient'
import { toRoleCode } from '../types/auth.types'
import type {
  AuthGateway,
  AuthSession,
  AuthUser,
  GoogleLoginResult,
  OtpChallenge,
  VerifyOtpResult,
} from '../types/auth.types'

interface OtpApiResponse {
  success: boolean
  message: string
  expiresInSeconds?: number | null
  retryAfterSeconds?: number | null
}

interface VerifyOtpApiResponse extends OtpApiResponse {
  accessToken?: string
  expiresAt?: string
  userId?: string
  fullName?: string
  email?: string | null
  roleCode?: string
  isNewUser?: boolean
}

interface GoogleLoginApiResponse {
  accessToken: string
  expiresAt: string
  userId: string
  fullName: string
  email?: string | null
  roleCode: string
  isNewUser: boolean
}

interface CurrentUserApiResponse {
  userId: string
  role?: string
  roleCode?: string
  email?: string | null
}

function mapOtpSession(
  response: VerifyOtpApiResponse,
  phoneNumber: string,
): AuthSession | null {
  if (
    !response.accessToken ||
    !response.expiresAt ||
    !response.userId ||
    !response.roleCode
  ) {
    return null
  }

  return {
    accessToken: response.accessToken,
    expiresAt: response.expiresAt,
    isNewUser: response.isNewUser ?? false,
    user: {
      userId: response.userId,
      fullName: response.fullName,
      email: response.email ?? null,
      phoneNumber,
      roleCode: toRoleCode(response.roleCode),
    },
  }
}

export class HttpAuthGateway implements AuthGateway {
  async sendOtp(phoneNumber: string): Promise<OtpChallenge> {
    const response = await apiRequest<OtpApiResponse>('/api/otp/send', {
      method: 'POST',
      body: { phoneNumber, purpose: 0 },
    })

    if (!response.success) {
      throw new ApiError(
        response.message || 'Unable to send OTP.',
        400,
        response,
      )
    }

    return {
      phoneNumber,
      expiresInSeconds: response.expiresInSeconds ?? 300,
      retryAfterSeconds: response.retryAfterSeconds ?? 60,
    }
  }

  async verifyOtp(phoneNumber: string, otp: string): Promise<VerifyOtpResult> {
    const response = await apiRequest<VerifyOtpApiResponse>('/api/otp/verify', {
      method: 'POST',
      body: { phoneNumber, otp, purpose: 0 },
    })

    if (!response.success) {
      throw new ApiError(
        response.message || 'Unable to verify OTP.',
        400,
        response,
      )
    }

    return {
      message: response.message,
      session: mapOtpSession(response, phoneNumber),
    }
  }

  async loginWithGoogle(idToken: string): Promise<GoogleLoginResult> {
    const response = await apiRequest<GoogleLoginApiResponse>(
      '/api/auth/google',
      {
        method: 'POST',
        body: { idToken },
      },
    )

    return {
      session: {
        accessToken: response.accessToken,
        expiresAt: response.expiresAt,
        isNewUser: response.isNewUser,
        user: {
          userId: response.userId,
          fullName: response.fullName,
          email: response.email ?? null,
          roleCode: toRoleCode(response.roleCode),
        },
      },
    }
  }

  async getCurrentUser(accessToken: string): Promise<AuthUser> {
    const response = await apiRequest<CurrentUserApiResponse>('/api/auth/me', {
      token: accessToken,
    })

    return {
      userId: response.userId,
      email: response.email ?? null,
      roleCode: toRoleCode(response.roleCode ?? response.role),
    }
  }

  async completeOnboarding(): Promise<AuthSession> {
    throw new ApiError(
      'Profile setup is not available from the backend yet.',
      501,
    )
  }
}
