import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authStorage } from '../lib/authStorage'
import { useAuthGateway } from './useAuthGateway'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import {
  pendingVerificationCleared,
  sessionCleared,
  sessionEstablished,
} from '../../../store/slices/authSlice'
import type { AuthSession } from '../types/auth.types'

export function useAuth() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const gateway = useAuthGateway()
  const { status, session, pendingVerification } = useAppSelector(
    (state) => state.auth,
  )

  const signIn = useCallback(
    (nextSession: AuthSession) => {
      authStorage.save(nextSession)
      dispatch(sessionEstablished(nextSession))
    },
    [dispatch],
  )

  const signOut = useCallback(() => {
    void gateway.logout().catch(() => undefined)
    authStorage.clear()
    dispatch(sessionCleared())
    queryClient.clear()
  }, [dispatch, gateway, queryClient])

  const clearPendingVerification = useCallback(() => {
    dispatch(pendingVerificationCleared())
  }, [dispatch])

  return {
    status,
    session,
    pendingVerification,
    user: session?.user ?? null,
    isAuthenticated: status === 'authenticated',
    isPendingOnboarding: status === 'pendingOnboarding',
    signIn,
    signOut,
    clearPendingVerification,
  }
}
