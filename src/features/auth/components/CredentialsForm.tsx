import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { env } from '../../../config/env'
import { useAuthGateway } from '../hooks/useAuthGateway'
import { getErrorMessage } from '../lib/errors'
import {
  hasCredentialErrors,
  validateCredentials,
  type CredentialErrors,
  type CredentialValues,
} from '../schemas/authSchemas'
import { GoogleSignInButton } from './GoogleSignInButton'
import { PasswordVisibilityToggle } from './PasswordVisibilityToggle'

export function CredentialsForm({
  onContinue,
}: {
  onContinue: (username: string) => void
}) {
  const gateway = useAuthGateway()
  const [values, setValues] = useState<CredentialValues>({
    username: '',
    password: '',
  })
  const [errors, setErrors] = useState<CredentialErrors>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function updateField(name: keyof CredentialValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    if (formError) setFormError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const validationErrors = validateCredentials(values)
    setErrors(validationErrors)
    if (hasCredentialErrors(validationErrors)) return
    setFormError('')
    setBusy(true)
    try {
      onContinue(
        await gateway.startLogin(values.username.trim(), values.password),
      )
    } catch (reason) {
      setFormError(getErrorMessage(reason, 'Unable to sign in. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="login-title">
      <h1 id="login-title">Welcome back</h1>
      <p className="auth-subtitle">
        Sign in with your username and password. Next, you’ll verify your phone.
      </p>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="login-username">
            Username
          </label>
          <div
            className={`auth-input-wrap${errors.username ? ' has-error' : ''}`}
          >
            <input
              id="login-username"
              className="auth-input"
              name="username"
              autoComplete="username"
              placeholder="Enter your username"
              value={values.username}
              onChange={(event) => updateField('username', event.target.value)}
              disabled={busy}
              autoFocus
              aria-invalid={errors.username ? true : undefined}
              aria-describedby={
                errors.username ? 'login-username-error' : undefined
              }
            />
          </div>
          {errors.username ? (
            <p id="login-username-error" className="auth-error" role="alert">
              {errors.username}
            </p>
          ) : null}
        </div>
        <div className="auth-field">
          <label className="auth-label" htmlFor="login-password">
            Password
          </label>
          <div
            className={`auth-input-wrap${errors.password ? ' has-error' : ''}`}
          >
            <input
              id="login-password"
              className="auth-input"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={values.password}
              onChange={(event) => updateField('password', event.target.value)}
              disabled={busy}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
            />
            <PasswordVisibilityToggle
              visible={showPassword}
              onToggle={() => setShowPassword((visible) => !visible)}
              disabled={busy}
            />
          </div>
          {errors.password ? (
            <p id="login-password-error" className="auth-error" role="alert">
              {errors.password}
            </p>
          ) : null}
        </div>
        {formError && (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        )}
        <button
          className="auth-button auth-button-primary"
          type="submit"
          disabled={busy}
        >
          {busy ? 'Checking…' : 'Continue'}
        </button>
      </form>
      <p className="auth-helper">
        New here? <Link to="/register">Create an account</Link>
      </p>
      {env.authMock && (
        <p className="auth-demo-note">Local demo: demo / demo1234</p>
      )}
      <div className="auth-divider">or</div>
      {env.googleClientId && !env.authMock ? (
        <GoogleSignInButton />
      ) : (
        <button
          className="auth-button auth-button-secondary"
          type="button"
          disabled
        >
          Continue with Google
        </button>
      )}
    </section>
  )
}
