import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { env } from '../../../config/env'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { PasswordVisibilityToggle } from '../components/PasswordVisibilityToggle'
import { useAuthGateway } from '../hooks/useAuthGateway'
import { useSendOtp } from '../hooks/useSendOtp'
import { getErrorMessage } from '../lib/errors'
import {
  hasRegistrationErrors,
  sanitizePhoneInput,
  toE164,
  validateRegistration,
  type RegistrationErrors,
  type RegistrationValues,
} from '../schemas/authSchemas'

const fields = [
  {
    name: 'fullName',
    label: 'Full name',
    autoComplete: 'name',
    type: 'text',
    placeholder: 'Enter your full name',
    maxLength: 100,
  },
  {
    name: 'username',
    label: 'Username',
    autoComplete: 'username',
    type: 'text',
    placeholder: 'Choose a username',
    maxLength: 40,
  },
  {
    name: 'password',
    label: 'Password',
    autoComplete: 'new-password',
    type: 'password',
    placeholder: 'At least 12 characters',
    maxLength: 128,
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    autoComplete: 'new-password',
    type: 'password',
    placeholder: 'Re-enter your password',
    maxLength: 128,
  },
  {
    name: 'phoneNumber',
    label: 'Phone number',
    autoComplete: 'tel-national',
    type: 'tel',
    placeholder: '98765 43210',
    maxLength: 10,
  },
  {
    name: 'city',
    label: 'City',
    autoComplete: 'address-level2',
    type: 'text',
    placeholder: 'Where do you play?',
    maxLength: 100,
  },
] as const

const initialValues: RegistrationValues = {
  fullName: '',
  username: '',
  password: '',
  confirmPassword: '',
  phoneNumber: '',
  city: '',
}

export function RegisterPage() {
  const gateway = useAuthGateway()
  const send = useSendOtp()
  const navigate = useNavigate()
  const [values, setValues] = useState<RegistrationValues>(initialValues)
  const [errors, setErrors] = useState<RegistrationErrors>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<string, boolean>
  >({})

  function updateField(name: keyof RegistrationValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    if (formError) setFormError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const validationErrors = validateRegistration(values)
    setErrors(validationErrors)
    if (hasRegistrationErrors(validationErrors)) return
    setFormError('')
    setBusy(true)
    try {
      const phoneNumber = toE164(values.phoneNumber)
      await gateway.register({
        username: values.username.trim(),
        password: values.password,
        fullName: values.fullName.trim(),
        city: values.city.trim(),
        phoneNumber,
      })
      await send.mutateAsync(phoneNumber)
      navigate('/verify-otp', { state: { signup: true } })
    } catch (reason) {
      setFormError(getErrorMessage(reason, 'Could not start registration.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-content" aria-labelledby="register-title">
      <h1 id="register-title">Create an account</h1>
      <p className="auth-subtitle">
        We’ll send a verification code to your WhatsApp number.
      </p>
      <form
        className="auth-form auth-form-register"
        onSubmit={submit}
        noValidate
      >
        {fields.map(
          ({ name, label, autoComplete, type, placeholder, maxLength }) => (
            <div key={name} className="auth-field">
              <label className="auth-label" htmlFor={name}>
                {label}
              </label>
              <div
                className={`auth-input-wrap${errors[name] ? ' has-error' : ''}`}
              >
                {type === 'tel' && (
                  <span aria-hidden="true" className="auth-input-prefix">
                    +91
                  </span>
                )}
                <input
                  id={name}
                  className="auth-input"
                  name={name}
                  autoComplete={autoComplete}
                  type={
                    type === 'password' && visiblePasswords[name]
                      ? 'text'
                      : type
                  }
                  inputMode={type === 'tel' ? 'numeric' : undefined}
                  placeholder={placeholder}
                  value={values[name]}
                  onChange={(event) => {
                    const next =
                      type === 'tel'
                        ? sanitizePhoneInput(event.target.value)
                        : event.target.value
                    updateField(name, next)
                  }}
                  maxLength={maxLength}
                  disabled={busy}
                  autoFocus={name === 'fullName'}
                  aria-invalid={errors[name] ? true : undefined}
                  aria-describedby={errors[name] ? `${name}-error` : undefined}
                />
                {type === 'password' ? (
                  <PasswordVisibilityToggle
                    visible={Boolean(visiblePasswords[name])}
                    onToggle={() =>
                      setVisiblePasswords((current) => ({
                        ...current,
                        [name]: !current[name],
                      }))
                    }
                    label={label.toLowerCase()}
                    disabled={busy}
                  />
                ) : null}
              </div>
              {errors[name] ? (
                <p id={`${name}-error`} className="auth-error" role="alert">
                  {errors[name]}
                </p>
              ) : null}
            </div>
          ),
        )}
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
          {busy ? 'Sending…' : 'Send OTP'}
        </button>
      </form>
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
      <p className="auth-helper">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </section>
  )
}
