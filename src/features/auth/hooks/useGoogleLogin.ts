import { useMutation } from '@tanstack/react-query'
import { useAuth } from './useAuth'
import { useAuthGateway } from './useAuthGateway'

export function useGoogleLogin() {
  const gateway = useAuthGateway()
  const { signIn } = useAuth()

  return useMutation({
    mutationFn: (idToken: string) => gateway.loginWithGoogle(idToken),
    onSuccess: (result) => signIn(result.session),
  })
}
