import { beforeEach, describe, expect, it } from 'vitest'
import { authStorage } from '../../../src/features/auth/lib/authStorage'
import { hasAnyRole } from '../../../src/features/auth/lib/access'
import { getPostAuthRedirect } from '../../../src/features/auth/lib/redirect'
import {
  isRoleCode,
  toRoleCode,
} from '../../../src/features/auth/types/auth.types'
import { store } from '../../../src/store/store'
import {
  otpRequested,
  pendingVerificationCleared,
  restoreSession,
  sessionCleared,
  sessionEstablished,
} from '../../../src/store/slices/authSlice'
import { createTestSession } from '../../helpers/authTestUtils'
import { queryClient } from '../../../src/app/queryClient'

beforeEach(() => {
  authStorage.clear()
  store.dispatch(sessionCleared())
  queryClient.clear()
})

describe('auth storage', () => {
  it('saves and loads a valid session', () => {
    const session = createTestSession()
    authStorage.save(session)
    expect(authStorage.load()).toEqual(session)
  })

  it('saves and loads a cookie session without an access token', () => {
    const session = createTestSession({ accessToken: undefined })
    authStorage.save(session)
    expect(authStorage.load()).toEqual(session)
  })

  it('discards expired or malformed sessions', () => {
    authStorage.save(
      createTestSession({
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      }),
    )
    expect(authStorage.load()).toBeNull()

    window.sessionStorage.setItem('booknplay.auth.session', '{bad json')
    expect(authStorage.load()).toBeNull()
  })
})

describe('auth state', () => {
  it('tracks OTP, onboarding, authenticated and cleared states', () => {
    store.dispatch(
      otpRequested({
        phoneNumber: '+919876543210',
        expiresAt: Date.now() + 300_000,
        resendAvailableAt: Date.now() + 60_000,
      }),
    )
    expect(store.getState().auth.status).toBe('pendingVerification')

    store.dispatch(sessionEstablished(createTestSession({ isNewUser: true })))
    expect(store.getState().auth.status).toBe('pendingOnboarding')

    store.dispatch(sessionEstablished(createTestSession({ isNewUser: false })))
    expect(store.getState().auth.status).toBe('authenticated')

    store.dispatch(sessionCleared())
    expect(store.getState().auth.status).toBe('anonymous')
    expect(store.getState().auth.session).toBeNull()
  })

  it('clears pending verification without touching onboarding', () => {
    store.dispatch(
      otpRequested({
        phoneNumber: '+919876543210',
        expiresAt: 1,
        resendAvailableAt: 2,
      }),
    )
    store.dispatch(pendingVerificationCleared())
    expect(store.getState().auth.status).toBe('anonymous')
    expect(store.getState().auth.pendingVerification).toBeNull()

    store.dispatch(restoreSession(null))
    expect(store.getState().auth.status).toBe('anonymous')
  })
})

describe('auth helpers', () => {
  it('checks roles and redirects safely', () => {
    expect(isRoleCode('TURF_OWNER')).toBe(true)
    expect(isRoleCode('UNKNOWN')).toBe(false)
    expect(toRoleCode('UNKNOWN')).toBe('PLAYER')
    expect(hasAnyRole('PLAYER', undefined)).toBe(true)
    expect(hasAnyRole('PLAYER', ['PLAYER'])).toBe(true)
    expect(hasAnyRole('PLAYER', ['TURF_OWNER'])).toBe(false)
    expect(getPostAuthRedirect({ from: '/bookings' })).toBe('/bookings')
    expect(getPostAuthRedirect({ from: '//evil.example' })).toBe('/')
    expect(getPostAuthRedirect(null)).toBe('/')
  })
})
