import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/queryClient'
import { routes } from '../../src/app/router'
import { MockAuthGateway } from '../../src/features/auth/api/mockAuthGateway'
import { authStorage } from '../../src/features/auth/lib/authStorage'
import type {
  AuthGateway,
  AuthSession,
  AuthUser,
} from '../../src/features/auth/types/auth.types'
import { store } from '../../src/store/store'
import {
  restoreSession,
  sessionCleared,
} from '../../src/store/slices/authSlice'

export function createTestSession(
  overrides: Partial<AuthSession> = {},
): AuthSession {
  const user: AuthUser = {
    userId: 'test-user',
    fullName: 'Test Player',
    email: 'test@example.com',
    roleCode: 'PLAYER',
    ...overrides.user,
  }

  return {
    accessToken: 'test-token',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    user,
    isNewUser: false,
    ...overrides,
  }
}

export function resetTestAuth() {
  authStorage.clear()
  store.dispatch(sessionCleared())
  queryClient.clear()
}

interface RenderRouteOptions {
  session?: AuthSession
  gateway?: AuthGateway
}

export function renderRoute(path: string, options: RenderRouteOptions = {}) {
  resetTestAuth()

  const gateway =
    options.gateway ??
    new MockAuthGateway(options.session ? { sessions: [options.session] } : {})

  if (options.session) {
    authStorage.save(options.session)
    store.dispatch(restoreSession(options.session))
  }

  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const result = render(
    <AppProviders authGateway={gateway}>
      <RouterProvider router={router} />
    </AppProviders>,
  )

  return { ...result, router, gateway }
}
