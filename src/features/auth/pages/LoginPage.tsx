import { type FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { env } from '../../../config/env'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { useSendOtp } from '../hooks/useSendOtp'
import { getErrorMessage } from '../lib/errors'
import { getPostAuthRedirect } from '../lib/redirect'
import {
  sanitizePhoneInput,
  toE164,
  validatePhoneNumber,
} from '../schemas/authSchemas'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const sendOtp = useSendOtp()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const validationError = validatePhoneNumber(phone)
    if (validationError) {
      setPhoneError(validationError)
      return
    }

    setPhoneError(null)
    sendOtp.mutate(toE164(phone), {
      onSuccess: () => {
        navigate('/verify-otp', {
          state: { from: getPostAuthRedirect(location.state) },
        })
      },
      onError: (error) => {
        setFormError(
          getErrorMessage(error, 'Unable to send OTP. Please try again.'),
        )
      },
    })
  }

  return (
    <section className="auth-content" aria-labelledby="login-title">
      <h1 id="login-title">Welcome back</h1>
      <p className="auth-subtitle">
        Sign in with your phone number to find games, book venues, and join your
        teams.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="phone">
            Phone number
          </label>
          <div className={`auth-input-wrap${phoneError ? ' has-error' : ''}`}>
            <span className="auth-input-prefix" aria-hidden="true">
              +91
            </span>
            <input
              id="phone"
              name="phone"
              className="auth-input"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="98765 43210"
              value={phone}
              onChange={(event) => {
                setPhone(sanitizePhoneInput(event.target.value))
                if (phoneError) setPhoneError(null)
                if (formError) setFormError(null)
              }}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? 'phone-error' : undefined}
              disabled={sendOtp.isPending}
              autoFocus
            />
          </div>
          {phoneError ? (
            <p id="phone-error" className="auth-error" role="alert">
              {phoneError}
            </p>
          ) : null}
        </div>

        {formError ? (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        ) : null}

        <button
          className="auth-button auth-button-primary"
          type="submit"
          disabled={sendOtp.isPending}
        >
          {sendOtp.isPending ? 'Sending OTP...' : 'Send OTP'}
        </button>
      </form>

      <div className="auth-divider">or</div>

      {env.googleClientId ? (
        <GoogleSignInButton />
      ) : (
        <>
          <button
            className="auth-button auth-button-secondary"
            type="button"
            disabled
          >
            Continue with Google
          </button>
          <p className="auth-helper">Google sign-in is not configured yet.</p>
        </>
      )}

      {env.authMock ? (
        <p className="auth-demo-note">
          Local demo mode: use OTP <strong>123456</strong> after sending a code.
        </p>
      ) : null}

      <p className="auth-helper">
        New to BookNPlay? Sign in with your phone to create your account.
      </p>
    </section>
  )
}
