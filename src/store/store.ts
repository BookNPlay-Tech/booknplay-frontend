import { configureStore } from '@reduxjs/toolkit'
import { authStorage } from '../features/auth/lib/authStorage'
import { rootReducer } from './rootReducer'
import { restoreSession } from './slices/authSlice'

export const store = configureStore({ reducer: rootReducer })

store.dispatch(restoreSession(authStorage.load()))

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
