import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getPostAuthRedirect } from '../lib/redirect'

export function PublicOnlyRoute({ children }: { children?: ReactNode }) {
  const { status, session } = useAuth()
  const location = useLocation()

  if (status === 'pendingOnboarding') {
    return <Navigate to="/complete-profile" replace />
  }

  if (status === 'authenticated' && session) {
    return <Navigate to={getPostAuthRedirect(location.state)} replace />
  }

  return children ?? <Outlet />
}
