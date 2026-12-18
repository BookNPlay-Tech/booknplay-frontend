import type { RoleCode } from '../types/auth.types'

export function hasAnyRole(
  role: RoleCode,
  allowedRoles: readonly RoleCode[] | undefined,
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true
  return allowedRoles.includes(role)
}
