import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../src/api/httpClient'
import { HttpAuthGateway } from '../../../src/features/auth/api/httpAuthGateway'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as unknown as Response
}

const fetchMock = vi.fn()

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

async function startLogin() {
  vi.stubGlobal('fetch', fetchMock)
  const gateway = new HttpAuthGateway()
  fetchMock.mockResolvedValueOnce(jsonResponse({ challengeId: 'login-1' }))
  await gateway.startLogin('demo', 'test-password')
  return gateway
}

describe('HttpAuthGateway', () => {
  it('blocks OTP until the server issues a login challenge', async () => {
    vi.stubGlobal('fetch', fetchMock)
    const gateway = new HttpAuthGateway()
    fetchMock.mockResolvedValueOnce(jsonResponse({ challengeId: 123 }))
    await expect(
      gateway.startLogin('demo', 'test-password'),
    ).rejects.toMatchObject({ status: 502 })
    await expect(gateway.sendOtp('+919876543210')).rejects.toMatchObject({
      status: 401,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sends the challenge id to the cookie-based OTP endpoint', async () => {
    const gateway = await startLogin()
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OTP sent successfully.',
        expiresInSeconds: 300,
        retryAfterSeconds: 60,
      }),
    )

    const challenge = await gateway.sendOtp('+919876543210')

    expect(challenge).toEqual({
      phoneNumber: '+919876543210',
      expiresInSeconds: 300,
      retryAfterSeconds: 60,
    })
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/otp/send',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({
          challengeId: 'login-1',
          phoneNumber: '+919876543210',
        }),
        headers: expect.objectContaining({
          'X-BookNPlay': '1',
        }),
      }),
    )
  })

  it('creates a cookie session from the profile returned after OTP verification', async () => {
    const gateway = await startLogin()
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        userId: 'user-1',
        fullName: 'Bishir',
        email: 'bishir@example.com',
        roleCode: 'PLAYER',
        city: 'Kochi',
        isNewUser: false,
      }),
    )

    const result = await gateway.verifyOtp('+919876543210', '123456')

    expect(result.message).toBe('OTP verified successfully.')
    expect(result.session).toMatchObject({
      isNewUser: false,
      user: {
        userId: 'user-1',
        fullName: 'Bishir',
        email: 'bishir@example.com',
        phoneNumber: '+919876543210',
        city: 'Kochi',
        roleCode: 'PLAYER',
      },
    })
    expect(result.session?.accessToken).toBeUndefined()
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/otp/verify',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({
          challengeId: 'login-1',
          phoneNumber: '+919876543210',
          otp: '123456',
        }),
      }),
    )
  })

  it('maps a new Google user and reads the profile from cookies', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          userId: 'google-user',
          fullName: 'Asha',
          email: null,
          roleCode: 'PLAYER',
          city: null,
          isNewUser: true,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          userId: 'google-user',
          fullName: 'Asha',
          email: null,
          roleCode: 'PLAYER',
          city: null,
          isNewUser: true,
        }),
      )

    const gateway = new HttpAuthGateway()
    const google = await gateway.loginWithGoogle('google-id-token')
    expect(google.session?.isNewUser).toBe(true)
    expect(google.session?.user.roleCode).toBe('PLAYER')
    expect(google.session?.accessToken).toBeUndefined()
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/auth/google',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ idToken: 'google-id-token' }),
      }),
    )

    const currentUser = await gateway.getCurrentUser()
    expect(currentUser).toMatchObject({
      userId: 'google-user',
      roleCode: 'PLAYER',
      email: null,
    })
    const meOptions = fetchMock.mock.calls[1][1] as RequestInit
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/me')
    expect(meOptions.credentials).toBe('include')
    expect(
      (meOptions.headers as Record<string, string>).Authorization,
    ).toBeUndefined()
    expect((meOptions.headers as Record<string, string>)['X-BookNPlay']).toBe(
      '1',
    )
  })

  it('completes Google linking after local OTP verification', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          {
            code: 'google_link_required',
            challengeId: 'link-challenge-1',
            message: 'Link your Google account.',
          },
          409,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ challengeId: 'login-1' }))
      .mockResolvedValueOnce(
        jsonResponse({
          userId: 'local-user',
          fullName: 'Bishir',
          email: 'bishir@example.com',
          roleCode: 'PLAYER',
          city: 'Kochi',
          isNewUser: false,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          userId: 'local-user',
          fullName: 'Bishir',
          email: 'bishir@example.com',
          roleCode: 'PLAYER',
          city: 'Kochi',
          isNewUser: false,
        }),
      )

    const gateway = new HttpAuthGateway()
    const google = await gateway.loginWithGoogle('google-id-token')

    expect(google.session).toBeUndefined()
    expect(google.linkRequired).toEqual({
      challengeId: 'link-challenge-1',
      message: 'Link your Google account.',
    })

    await gateway.startLogin('demo', 'test-password')
    const verified = await gateway.verifyOtp('+919876543210', '123456')

    expect(verified.message).toBe('Google account linked successfully.')
    expect(verified.session?.user.email).toBe('bishir@example.com')
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/auth/otp/verify',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({
          challengeId: 'login-1',
          phoneNumber: '+919876543210',
          otp: '123456',
        }),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/auth/link/google',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({
          idToken: 'google-id-token',
          challengeId: 'link-challenge-1',
        }),
        headers: expect.objectContaining({
          'X-BookNPlay': '1',
        }),
      }),
    )
  })

  it('completes Google onboarding with the cookie session', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        userId: 'google-user',
        fullName: 'Asha Rao',
        email: null,
        roleCode: 'PLAYER',
        city: 'Kochi',
        isNewUser: false,
      }),
    )

    const gateway = new HttpAuthGateway()
    const session = await gateway.completeOnboarding({
      fullName: 'Asha Rao',
      city: 'Kochi',
    })

    expect(session.isNewUser).toBe(false)
    expect(session.user).toMatchObject({
      userId: 'google-user',
      fullName: 'Asha Rao',
      city: 'Kochi',
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/profile',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        body: JSON.stringify({ fullName: 'Asha Rao', city: 'Kochi' }),
      }),
    )
  })

  it('logs out through the cookie endpoint', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(jsonResponse(undefined, 204))
    const gateway = new HttpAuthGateway()

    await gateway.logout()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('surfaces API errors and handles an unauthenticated cookie session', async () => {
    const gateway = await startLogin()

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

    await expect(gateway.sendOtp('+919876543210')).rejects.toMatchObject({
      status: 429,
      message: 'Please wait before requesting another OTP.',
      retryAfterSeconds: 42,
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'Unauthorized' }, 401),
    )
    await expect(gateway.getCurrentUser()).rejects.toBeInstanceOf(ApiError)
  })
})
