import type { ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function OnboardingRoute({ children }: { children?: ReactNode }) {
  const { status, session } = useAuth()

  if (status === 'pendingOnboarding' && session) {
    return children ?? <Outlet />
  }

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  if (status === 'pendingVerification') {
    return <Navigate to="/verify-otp" replace />
  }

  return <Navigate to="/login" replace />
}
