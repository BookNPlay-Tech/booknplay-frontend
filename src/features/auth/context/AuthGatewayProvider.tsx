import type { ReactNode } from 'react'
import type { AuthGateway } from '../types/auth.types'
import { AuthGatewayContext } from './AuthGatewayContext'

export function AuthGatewayProvider({
  gateway,
  children,
}: {
  gateway: AuthGateway
  children: ReactNode
}) {
  return (
    <AuthGatewayContext.Provider value={gateway}>
      {children}
    </AuthGatewayContext.Provider>
  )
}
