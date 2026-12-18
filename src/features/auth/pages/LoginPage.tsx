import { type FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { env } from '../../../config/env'
import { CredentialsForm } from '../components/CredentialsForm'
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
  const [username, setUsername] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const sendOtp = useSendOtp()
  const linkNotice =
    typeof location.state === 'object' &&
    location.state !== null &&
    'googleLinkNotice' in location.state &&
    typeof (location.state as { googleLinkNotice?: unknown })
      .googleLinkNotice === 'string'
      ? (location.state as { googleLinkNotice: string }).googleLinkNotice
      : null

  if (!username) {
    return (
      <>
        {linkNotice ? (
          <p className="auth-status" role="status">
            {linkNotice}
          </p>
        ) : null}
        <CredentialsForm onContinue={setUsername} />
      </>
    )
  }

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
          state: {
            from: getPostAuthRedirect(location.state),
            googleLinkPending: Boolean(linkNotice),
          },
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
    <>
      {linkNotice ? (
        <p className="auth-status" role="status">
          {linkNotice}
        </p>
      ) : null}
      <section className="auth-content" aria-labelledby="login-title">
        <h1 id="login-title">Verify your phone</h1>
        <p className="auth-subtitle">
          Enter the mobile number for <strong>{username}</strong> to receive a
          one-time code.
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

        <button
          type="button"
          className="auth-link-button"
          disabled={sendOtp.isPending}
          onClick={() => {
            setUsername('')
            setPhone('')
            setPhoneError(null)
            setFormError(null)
          }}
        >
          Use another account
        </button>

        {env.authMock ? (
          <p className="auth-demo-note">
            Local demo mode: use OTP <strong>123456</strong> after sending a
            code.
          </p>
        ) : null}
      </section>
    </>
  )
}
