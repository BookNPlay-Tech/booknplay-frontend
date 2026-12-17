import { useMutation } from '@tanstack/react-query'
import { useAuth } from './useAuth'
import { useAuthGateway } from './useAuthGateway'
import type { OnboardingProfile } from '../types/auth.types'

export function useCompleteOnboarding() {
  const gateway = useAuthGateway()
  const { session, signIn } = useAuth()

  return useMutation({
    mutationFn: async (profile: OnboardingProfile) => {
      if (!session?.accessToken) {
        throw new Error('Your session has expired. Please sign in again.')
      }
      return gateway.completeOnboarding(profile, session.accessToken)
    },
    onSuccess: (updatedSession) => signIn(updatedSession),
  })
}
