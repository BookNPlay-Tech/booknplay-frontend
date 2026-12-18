import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getPostAuthRedirect } from '../lib/redirect'
import { useAuth } from '../hooks/useAuth'

export function PendingVerificationRoute({
  children,
}: {
  children?: ReactNode
}) {
  const { status, pendingVerification } = useAuth()
  const location = useLocation()

  if (status === 'authenticated') {
    return <Navigate to={getPostAuthRedirect(location.state)} replace />
  }

  if (status === 'pendingOnboarding') {
    return <Navigate to="/complete-profile" replace />
  }

  if (status !== 'pendingVerification' || !pendingVerification) {
    return <Navigate to="/login" replace />
  }

  return children ?? <Outlet />
}
