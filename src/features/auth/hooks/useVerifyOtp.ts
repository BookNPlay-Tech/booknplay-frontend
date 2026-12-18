import { useMutation } from '@tanstack/react-query'
import { useAuth } from './useAuth'
import { useAuthGateway } from './useAuthGateway'

export interface VerifyOtpVariables {
  phoneNumber: string
  otp: string
}

export function useVerifyOtp() {
  const gateway = useAuthGateway()
  const { signIn } = useAuth()

  return useMutation({
    mutationFn: ({ phoneNumber, otp }: VerifyOtpVariables) =>
      gateway.verifyOtp(phoneNumber, otp),
    onSuccess: (result) => {
      if (result.session) signIn(result.session)
    },
  })
}
