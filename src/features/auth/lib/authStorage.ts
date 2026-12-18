import type { AuthUser, AuthSession } from '../types/auth.types'
import { isRoleCode } from '../types/auth.types'

const STORAGE_KEY = 'booknplay.auth.session'

export interface AuthStorage {
  load(): AuthSession | null
  save(session: AuthSession): void
  clear(): void
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) return false
  const user = value as Record<string, unknown>
  return (
    typeof user.userId === 'string' &&
    typeof user.roleCode === 'string' &&
    isRoleCode(user.roleCode)
  )
}

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false
  const session = value as Record<string, unknown>
  return (
    (session.accessToken === undefined ||
      (typeof session.accessToken === 'string' &&
        Boolean(session.accessToken.trim()))) &&
    typeof session.expiresAt === 'string' &&
    Number.isFinite(Date.parse(session.expiresAt)) &&
    typeof session.isNewUser === 'boolean' &&
    isAuthUser(session.user)
  )
}

export const authStorage: AuthStorage = {
  load() {
    if (typeof window === 'undefined') return null

    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY)
      if (!raw) return null

      const parsed: unknown = JSON.parse(raw)
      if (!isAuthSession(parsed)) {
        window.sessionStorage.removeItem(STORAGE_KEY)
        return null
      }

      if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
        window.sessionStorage.removeItem(STORAGE_KEY)
        return null
      }

      return parsed
    } catch {
      return null
    }
  },

  save(session) {
    if (typeof window === 'undefined') return

    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      return
    }
  },

  clear() {
    if (typeof window === 'undefined') return

    try {
      window.sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      return
    }
  },
}
