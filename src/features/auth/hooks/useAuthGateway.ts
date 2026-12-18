import { useContext } from 'react'
import { AuthGatewayContext } from '../context/AuthGatewayContext'
import type { AuthGateway } from '../types/auth.types'

export function useAuthGateway(): AuthGateway {
  const gateway = useContext(AuthGatewayContext)
  if (!gateway) {
    throw new Error('useAuthGateway must be used within AuthGatewayProvider')
  }
  return gateway
}
