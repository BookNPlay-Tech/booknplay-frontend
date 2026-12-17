import { env } from '../../../config/env'
import type { AuthGateway } from '../types/auth.types'
import { HttpAuthGateway } from './httpAuthGateway'
import { MockAuthGateway } from './mockAuthGateway'

export function createAuthGateway(): AuthGateway {
  if (import.meta.env.DEV && env.authMock) return new MockAuthGateway()
  return new HttpAuthGateway()
}
