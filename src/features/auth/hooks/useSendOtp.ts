import { useMutation } from '@tanstack/react-query'
import { useAppDispatch } from '../../../store/hooks'
import { otpRequested } from '../../../store/slices/authSlice'
import { useAuthGateway } from './useAuthGateway'

export function useSendOtp() {
  const gateway = useAuthGateway()
  const dispatch = useAppDispatch()

  return useMutation({
    mutationFn: (phoneNumber: string) => gateway.sendOtp(phoneNumber),
    onSuccess: (challenge) => {
      const now = Date.now()
      dispatch(
        otpRequested({
          phoneNumber: challenge.phoneNumber,
          expiresAt: now + challenge.expiresInSeconds * 1000,
          resendAvailableAt: now + challenge.retryAfterSeconds * 1000,
        }),
      )
    },
  })
}
