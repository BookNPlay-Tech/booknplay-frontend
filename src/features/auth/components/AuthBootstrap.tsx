import { useEffect, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { setUnauthorizedHandler } from '../../../api/httpClient'
import { isUnauthorizedError } from '../lib/errors'
import { useAuth } from '../hooks/useAuth'
import { useAuthGateway } from '../hooks/useAuthGateway'

export function AuthBootstrap({ children }: { children: ReactNode }) {
  const gateway = useAuthGateway()
  const { session, signOut } = useAuth()
  const token = session?.accessToken

  useEffect(() => {
    setUnauthorizedHandler((rejected) => {
      if (rejected === token) signOut()
    })
    return () => setUnauthorizedHandler(null)
  }, [token, signOut])

  useEffect(() => {
    if (!session) return
    const remaining = Date.parse(session.expiresAt) - Date.now()
    const timer = window.setTimeout(signOut, Math.max(0, remaining))
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  const sessionCheck = useQuery({
    queryKey: ['auth', 'me', session?.user.userId],
    queryFn: () => {
      if (!token) throw new Error('Missing access token.')
      return gateway.getCurrentUser(token)
    },
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  })

  const identity = sessionCheck.data
  const invalid =
    isUnauthorizedError(sessionCheck.error) ||
    (identity &&
      (identity.userId !== session?.user.userId ||
        identity.roleCode !== session?.user.roleCode))
  useEffect(() => {
    if (invalid) signOut()
  }, [invalid, signOut])

  if (!session) return children
  if (sessionCheck.isPending || invalid)
    return <p role="status">Checking your session…</p>
  if (sessionCheck.isError) {
    return (
      <main className="container">
        <p role="alert">We couldn't check your session.</p>
        <button onClick={() => void sessionCheck.refetch()}>Try again</button>
        <button onClick={signOut}>Sign out</button>
      </main>
    )
  }
  return children
}
