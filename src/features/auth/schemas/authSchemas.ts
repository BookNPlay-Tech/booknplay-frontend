import type { OnboardingProfile } from '../types/auth.types'

export const PHONE_PREFIX = '+91'
export const OTP_LENGTH = 6
export const PHONE_DIGITS_LENGTH = 10
export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,40}$/
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_LENGTH = 128

export interface OnboardingErrors {
  fullName?: string
  city?: string
}

export interface RegistrationValues {
  fullName: string
  username: string
  password: string
  confirmPassword: string
  phoneNumber: string
  city: string
}

export interface RegistrationErrors {
  fullName?: string
  username?: string
  password?: string
  confirmPassword?: string
  phoneNumber?: string
  city?: string
}

export interface CredentialValues {
  username: string
  password: string
}

export interface CredentialErrors {
  username?: string
  password?: string
}

export function sanitizePhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.length > PHONE_DIGITS_LENGTH && digits.startsWith('91')) {
    return digits.slice(2, PHONE_DIGITS_LENGTH + 2)
  }
  return digits.slice(0, PHONE_DIGITS_LENGTH)
}

export function validatePhoneNumber(phoneDigits: string): string | null {
  const digits = sanitizePhoneInput(phoneDigits)
  if (!digits) return 'Phone number is required.'
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return 'Enter a valid 10-digit mobile number.'
  }
  return null
}

export function toE164(phoneDigits: string): string {
  const digits = phoneDigits.replace(/\D/g, '')
  const local =
    digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return `${PHONE_PREFIX}${local}`
}

export function formatPhoneNumber(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '')
  const local =
    digits.length > PHONE_DIGITS_LENGTH
      ? digits.slice(-PHONE_DIGITS_LENGTH)
      : digits
  if (local.length !== PHONE_DIGITS_LENGTH) return phoneNumber
  return `${PHONE_PREFIX} ${local.slice(0, 5)} ${local.slice(5)}`
}

export function sanitizeOtpInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, OTP_LENGTH)
}

export function validateOtp(value: string): string | null {
  if (!value) return 'Enter the 6-digit code.'
  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value)) {
    return `Enter the ${OTP_LENGTH}-digit code.`
  }
  return null
}

export function validateFullName(value: string): string | null {
  const fullName = value.trim()
  if (!fullName) return 'Full name is required.'
  if (fullName.length < 2) return 'Enter at least 2 characters.'
  if (fullName.length > 100) return 'Full name must be 100 characters or fewer.'
  return null
}

export function validateCity(value: string): string | null {
  const city = value.trim()
  if (!city) return 'City is required.'
  if (city.length < 2) return 'Enter at least 2 characters.'
  if (city.length > 100) return 'City must be 100 characters or fewer.'
  return null
}

export function validateUsername(value: string): string | null {
  const username = value.trim()
  if (!username) return 'Username is required.'
  if (!USERNAME_PATTERN.test(username)) {
    return 'Use 3–40 letters, numbers, dots, underscores or hyphens.'
  }
  return null
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Password is required.'
  if (!value.trim()) return 'Password cannot be only spaces.'
  if (value.length < PASSWORD_MIN_LENGTH) {
    return 'Use at least 12 characters for your password.'
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return 'Password must be 128 characters or fewer.'
  }
  return null
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) return 'Confirm your password.'
  if (password !== confirmPassword) return 'Passwords do not match.'
  return null
}

export function validateCredentials(
  values: CredentialValues,
): CredentialErrors {
  const errors: CredentialErrors = {}
  const usernameError = validateUsername(values.username)
  if (usernameError) errors.username = usernameError
  if (!values.password) errors.password = 'Password is required.'
  else if (values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = 'Password must be 128 characters or fewer.'
  }
  return errors
}

export function validateRegistration(
  values: RegistrationValues,
): RegistrationErrors {
  const errors: RegistrationErrors = {}
  const fullNameError = validateFullName(values.fullName)
  if (fullNameError) errors.fullName = fullNameError

  const usernameError = validateUsername(values.username)
  if (usernameError) errors.username = usernameError

  const passwordError = validatePassword(values.password)
  if (passwordError) errors.password = passwordError

  const confirmPasswordError = validateConfirmPassword(
    values.password,
    values.confirmPassword,
  )
  if (confirmPasswordError) errors.confirmPassword = confirmPasswordError

  const phoneError = validatePhoneNumber(values.phoneNumber)
  if (phoneError) errors.phoneNumber = phoneError

  const cityError = validateCity(values.city)
  if (cityError) errors.city = cityError

  return errors
}

export function validateOnboardingProfile(
  profile: OnboardingProfile,
): OnboardingErrors {
  const errors: OnboardingErrors = {}
  const fullNameError = validateFullName(profile.fullName)
  if (fullNameError) errors.fullName = fullNameError
  const cityError = validateCity(profile.city)
  if (cityError) errors.city = cityError
  return errors
}

export function hasErrors(errors: OnboardingErrors): boolean {
  return Boolean(errors.fullName || errors.city)
}

export function hasRegistrationErrors(errors: RegistrationErrors): boolean {
  return Boolean(
    errors.fullName ||
    errors.username ||
    errors.password ||
    errors.confirmPassword ||
    errors.phoneNumber ||
    errors.city,
  )
}

export function hasCredentialErrors(errors: CredentialErrors): boolean {
  return Boolean(errors.username || errors.password)
}
