import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { queryClient } from './queryClient'
import { store } from '../store/store'
import { createAuthGateway } from '../features/auth/api/createAuthGateway'
import { AuthBootstrap } from '../features/auth/components/AuthBootstrap'
import { AuthGatewayProvider } from '../features/auth/context/AuthGatewayProvider'
import type { AuthGateway } from '../features/auth/types/auth.types'

const defaultAuthGateway = createAuthGateway()

export function AppProviders({
  children,
  authGateway = defaultAuthGateway,
}: {
  children: ReactNode
  authGateway?: AuthGateway
}) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AuthGatewayProvider gateway={authGateway}>
          <AuthBootstrap>{children}</AuthBootstrap>
        </AuthGatewayProvider>
      </QueryClientProvider>
    </Provider>
  )
}
