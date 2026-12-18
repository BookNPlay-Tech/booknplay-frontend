import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { hasAnyRole } from '../lib/access'
import type { RoleCode } from '../types/auth.types'

interface ProtectedRouteProps {
  allowedRoles?: readonly RoleCode[]
  children?: ReactNode
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { status, session } = useAuth()
  const location = useLocation()

  if (!session || status === 'anonymous' || status === 'pendingVerification') {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}${location.hash}`,
        }}
      />
    )
  }

  if (status === 'pendingOnboarding') {
    return <Navigate to="/complete-profile" replace />
  }

  if (!hasAnyRole(session.user.roleCode, allowedRoles)) {
    return <Navigate to="/" replace />
  }

  return children ?? <Outlet />
}
