import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useCompleteOnboarding } from '../hooks/useCompleteOnboarding'
import { getErrorMessage } from '../lib/errors'
import {
  hasErrors,
  validateOnboardingProfile,
  type OnboardingErrors,
} from '../schemas/authSchemas'

export function CompleteProfilePage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [errors, setErrors] = useState<OnboardingErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const completeOnboarding = useCompleteOnboarding()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const validationErrors = validateOnboardingProfile({ fullName, city })
    setErrors(validationErrors)
    if (hasErrors(validationErrors)) return

    completeOnboarding.mutate(
      { fullName: fullName.trim(), city: city.trim() },
      {
        onSuccess: () => navigate('/', { replace: true }),
        onError: (error) => {
          setFormError(
            getErrorMessage(
              error,
              'Unable to complete your profile. Please try again.',
            ),
          )
        },
      },
    )
  }

  return (
    <section className="auth-content" aria-labelledby="profile-title">
      <h1 id="profile-title">Set up your profile</h1>
      <p className="auth-subtitle">
        You&apos;re verified. Tell us a little about yourself to finish creating
        your account.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="fullName">
            Full name
          </label>
          <div
            className={`auth-input-wrap${errors.fullName ? ' has-error' : ''}`}
          >
            <input
              id="fullName"
              name="fullName"
              className="auth-input"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value)
                if (errors.fullName) {
                  setErrors((current) => ({ ...current, fullName: undefined }))
                }
                if (formError) setFormError(null)
              }}
              aria-invalid={errors.fullName ? true : undefined}
              aria-describedby={errors.fullName ? 'fullName-error' : undefined}
              disabled={completeOnboarding.isPending}
              autoFocus
            />
          </div>
          {errors.fullName ? (
            <p id="fullName-error" className="auth-error" role="alert">
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="city">
            City
          </label>
          <div className={`auth-input-wrap${errors.city ? ' has-error' : ''}`}>
            <input
              id="city"
              name="city"
              className="auth-input"
              type="text"
              autoComplete="address-level2"
              placeholder="Where do you play?"
              value={city}
              onChange={(event) => {
                setCity(event.target.value)
                if (errors.city) {
                  setErrors((current) => ({ ...current, city: undefined }))
                }
                if (formError) setFormError(null)
              }}
              aria-invalid={errors.city ? true : undefined}
              aria-describedby={errors.city ? 'city-error' : undefined}
              disabled={completeOnboarding.isPending}
            />
          </div>
          {errors.city ? (
            <p id="city-error" className="auth-error" role="alert">
              {errors.city}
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
          disabled={completeOnboarding.isPending}
        >
          {completeOnboarding.isPending ? 'Saving...' : 'Complete setup'}
        </button>
      </form>
      <button
        className="auth-link-button"
        type="button"
        disabled={completeOnboarding.isPending}
        onClick={signOut}
      >
        Sign out
      </button>
    </section>
  )
}
