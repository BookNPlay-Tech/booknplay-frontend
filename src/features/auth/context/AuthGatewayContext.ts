import { createContext } from 'react'
import type { AuthGateway } from '../types/auth.types'

export const AuthGatewayContext = createContext<AuthGateway | null>(null)
