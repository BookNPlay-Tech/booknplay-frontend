import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthSession } from '../../features/auth/types/auth.types'

export interface PendingVerification {
  phoneNumber: string
  expiresAt: number
  resendAvailableAt: number
}

export type AuthStatus =
  'anonymous' | 'pendingVerification' | 'pendingOnboarding' | 'authenticated'

export interface AuthState {
  status: AuthStatus
  session: AuthSession | null
  pendingVerification: PendingVerification | null
}

const initialState: AuthState = {
  status: 'anonymous',
  session: null,
  pendingVerification: null,
}

function statusForSession(session: AuthSession): AuthStatus {
  return session.isNewUser ? 'pendingOnboarding' : 'authenticated'
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    restoreSession(state, action: PayloadAction<AuthSession | null>) {
      state.session = action.payload
      state.pendingVerification = null
      state.status = action.payload
        ? statusForSession(action.payload)
        : 'anonymous'
    },
    otpRequested(state, action: PayloadAction<PendingVerification>) {
      state.pendingVerification = action.payload
      state.status = 'pendingVerification'
    },
    pendingVerificationCleared(state) {
      state.pendingVerification = null
      if (state.status === 'pendingVerification') {
        state.status = 'anonymous'
      }
    },
    sessionEstablished(state, action: PayloadAction<AuthSession>) {
      state.session = action.payload
      state.pendingVerification = null
      state.status = statusForSession(action.payload)
    },
    sessionCleared(state) {
      state.session = null
      state.pendingVerification = null
      state.status = 'anonymous'
    },
  },
})

export const {
  restoreSession,
  otpRequested,
  pendingVerificationCleared,
  sessionEstablished,
  sessionCleared,
} = authSlice.actions

export const authReducer = authSlice.reducer
