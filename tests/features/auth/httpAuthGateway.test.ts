import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, setUnauthorizedHandler } from '../../../src/api/httpClient'
import { HttpAuthGateway } from '../../../src/features/auth/api/httpAuthGateway'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

const fetchMock = vi.fn()

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
  setUnauthorizedHandler(null)
})

describe('HttpAuthGateway', () => {
  it('sends OTP with the numeric PhoneVerification purpose', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OTP sent successfully.',
        expiresInSeconds: 300,
      }),
    )

    const gateway = new HttpAuthGateway()
    const challenge = await gateway.sendOtp('+919876543210')

    expect(challenge).toEqual({
      phoneNumber: '+919876543210',
      expiresInSeconds: 300,
      retryAfterSeconds: 60,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/otp/send',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          phoneNumber: '+919876543210',
          purpose: 0,
        }),
      }),
    )
  })

  it('reports verified OTP without a session while the backend returns no token', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OTP verified successfully.',
      }),
    )

    const gateway = new HttpAuthGateway()
    const result = await gateway.verifyOtp('+919876543210', '123456')

    expect(result).toEqual({
      message: 'OTP verified successfully.',
      session: null,
    })
  })

  it('maps session fields when OTP verification returns them', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OTP verified successfully.',
        accessToken: 'otp-jwt',
        expiresAt: '2026-12-17T12:00:00Z',
        userId: 'user-1',
        fullName: 'Bishir',
        email: 'bishir@example.com',
        roleCode: 'PLAYER',
        isNewUser: true,
      }),
    )

    const gateway = new HttpAuthGateway()
    const result = await gateway.verifyOtp('+919876543210', '123456')

    expect(result.session).toEqual({
      accessToken: 'otp-jwt',
      expiresAt: '2026-12-17T12:00:00Z',
      isNewUser: true,
      user: {
        userId: 'user-1',
        fullName: 'Bishir',
        email: 'bishir@example.com',
        phoneNumber: '+919876543210',
        roleCode: 'PLAYER',
      },
    })
  })

  it('maps Google login and sends the bearer token to /api/auth/me', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: 'google-jwt',
          expiresAt: '2026-12-17T12:00:00Z',
          userId: 'google-user',
          fullName: 'Asha',
          email: null,
          roleCode: 'TURF_OWNER',
          isNewUser: false,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          userId: 'google-user',
          role: 'TURF_OWNER',
          email: null,
        }),
      )

    const gateway = new HttpAuthGateway()
    const google = await gateway.loginWithGoogle('google-id-token')
    expect(google.session.user.roleCode).toBe('TURF_OWNER')
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/auth/google',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ idToken: 'google-id-token' }),
      }),
    )

    const currentUser = await gateway.getCurrentUser('google-jwt')
    expect(currentUser).toEqual({
      userId: 'google-user',
      roleCode: 'TURF_OWNER',
      email: null,
    })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer google-jwt',
        }),
      }),
    )
  })

  it('surfaces API errors and triggers logout on an authenticated 401', async () => {
    vi.stubGlobal('fetch', fetchMock)
    const unauthorizedHandler = vi.fn()
    setUnauthorizedHandler(unauthorizedHandler)

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: false,
          message: 'Please wait before requesting another OTP.',
          retryAfterSeconds: 42,
        },
        429,
      ),
    )

    const gateway = new HttpAuthGateway()
    await expect(gateway.sendOtp('+919876543210')).rejects.toMatchObject({
      status: 429,
      message: 'Please wait before requesting another OTP.',
      retryAfterSeconds: 42,
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'Unauthorized' }, 401),
    )
    await expect(
      gateway.getCurrentUser('expired-token'),
    ).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
  })
})
