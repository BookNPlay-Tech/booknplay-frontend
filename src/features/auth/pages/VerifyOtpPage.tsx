import { type FormEvent, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { env } from '../../../config/env'
import { useAuth } from '../hooks/useAuth'
import { useSendOtp } from '../hooks/useSendOtp'
import { useVerifyOtp } from '../hooks/useVerifyOtp'
import { getErrorMessage } from '../lib/errors'
import { getPostAuthRedirect } from '../lib/redirect'
import {
  OTP_LENGTH,
  formatPhoneNumber,
  sanitizeOtpInput,
  validateOtp,
} from '../schemas/authSchemas'

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function VerifyOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { pendingVerification, clearPendingVerification } = useAuth()
  const verifyOtp = useVerifyOtp()
  const resendOtp = useSendOtp()
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [verifiedMessage, setVerifiedMessage] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const googleLinkPending =
    typeof location.state === 'object' &&
    location.state !== null &&
    'googleLinkPending' in location.state &&
    (location.state as { googleLinkPending?: unknown }).googleLinkPending ===
      true

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  if (!pendingVerification) return null

  const secondsUntilExpiry = Math.max(
    0,
    Math.ceil((pendingVerification.expiresAt - now) / 1000),
  )
  const secondsUntilResend = Math.max(
    0,
    Math.ceil((pendingVerification.resendAvailableAt - now) / 1000),
  )
  const isExpired = secondsUntilExpiry <= 0

  const handleBack = () => {
    clearPendingVerification()
    navigate(location.state?.signup ? '/register' : '/login', {
      replace: true,
      state: location.state,
    })
  }

  const handleVerify = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfoMessage(null)

    const validationError = validateOtp(otp)
    if (validationError) {
      setError(validationError)
      return
    }

    verifyOtp.mutate(
      { phoneNumber: pendingVerification.phoneNumber, otp },
      {
        onSuccess: (result) => {
          if (result.session) {
            const target = result.session.isNewUser
              ? '/complete-profile'
              : getPostAuthRedirect(location.state)
            navigate(target, { replace: true })
            return
          }

          setVerifiedMessage(
            'Your number is verified. Phone sign-in is not available yet. Return to login to try another method.',
          )
        },
        onError: (verificationError) => {
          setError(
            getErrorMessage(
              verificationError,
              'Unable to verify the code. Please try again.',
            ),
          )
        },
      },
    )
  }

  const handleResend = () => {
    setError(null)
    setInfoMessage(null)

    resendOtp.mutate(pendingVerification.phoneNumber, {
      onSuccess: () => {
        setOtp('')
        setNow(Date.now())
        setInfoMessage('A new code has been sent.')
      },
      onError: (resendError) => {
        setError(
          getErrorMessage(
            resendError,
            'Unable to resend the code. Please try again.',
          ),
        )
      },
    })
  }

  if (verifiedMessage) {
    return (
      <section className="auth-content" aria-labelledby="verify-title">
        <h1 id="verify-title">Check your messages</h1>
        <p className="auth-subtitle">
          Code verified for{' '}
          <strong>{formatPhoneNumber(pendingVerification.phoneNumber)}</strong>.
        </p>
        <div className="auth-status" role="status">
          {verifiedMessage}
        </div>
        <button
          className="auth-button auth-button-primary"
          type="button"
          onClick={handleBack}
        >
          Back to login
        </button>
      </section>
    )
  }

  return (
    <section className="auth-content" aria-labelledby="verify-title">
      <h1 id="verify-title">Check your messages</h1>
      <p className="auth-subtitle">
        We sent a {OTP_LENGTH}-digit code to{' '}
        <strong>{formatPhoneNumber(pendingVerification.phoneNumber)}</strong>.
      </p>

      {googleLinkPending ? (
        <p className="auth-status" role="status">
          After verifying this code, we’ll link your Google account.
        </p>
      ) : null}

      <form className="auth-form" onSubmit={handleVerify} noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="otp">
            {OTP_LENGTH}-digit code
          </label>
          <div className={`auth-input-wrap${error ? ' has-error' : ''}`}>
            <input
              id="otp"
              name="otp"
              className="auth-input auth-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={OTP_LENGTH}
              pattern="\d*"
              value={otp}
              onChange={(event) => {
                setOtp(sanitizeOtpInput(event.target.value))
                if (error) setError(null)
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'otp-error' : undefined}
              disabled={verifyOtp.isPending}
              autoFocus
            />
          </div>
          {error ? (
            <p id="otp-error" className="auth-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        {infoMessage ? (
          <p className="auth-status" role="status">
            {infoMessage}
          </p>
        ) : null}

        <button
          className="auth-button auth-button-primary"
          type="submit"
          disabled={verifyOtp.isPending || resendOtp.isPending || isExpired}
        >
          {verifyOtp.isPending ? 'Verifying...' : 'Verify OTP'}
        </button>
      </form>

      <div className="auth-meta">
        <span>
          {isExpired
            ? 'Code expired.'
            : `Code expires in ${formatCountdown(secondsUntilExpiry)}`}
        </span>
        <button
          type="button"
          className="auth-link-button"
          onClick={handleResend}
          disabled={
            secondsUntilResend > 0 || resendOtp.isPending || verifyOtp.isPending
          }
        >
          {resendOtp.isPending
            ? 'Sending...'
            : secondsUntilResend > 0
              ? `Resend in ${formatCountdown(secondsUntilResend)}`
              : 'Resend OTP'}
        </button>
      </div>

      <button
        type="button"
        className="auth-link-button auth-back"
        disabled={verifyOtp.isPending || resendOtp.isPending}
        onClick={handleBack}
      >
        Use a different number
      </button>

      {env.authMock ? (
        <p className="auth-demo-note">
          Local demo mode: enter <strong>123456</strong>.
        </p>
      ) : null}
    </section>
  )
}
