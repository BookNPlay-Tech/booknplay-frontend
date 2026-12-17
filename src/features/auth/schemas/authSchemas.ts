import type { OnboardingProfile } from '../types/auth.types'

export const PHONE_PREFIX = '+91'
export const OTP_LENGTH = 6
export const PHONE_DIGITS_LENGTH = 10

export interface OnboardingErrors {
  fullName?: string
  city?: string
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

export function validateOnboardingProfile(
  profile: OnboardingProfile,
): OnboardingErrors {
  const errors: OnboardingErrors = {}
  const fullName = profile.fullName.trim()
  const city = profile.city.trim()

  if (!fullName) {
    errors.fullName = 'Full name is required.'
  } else if (fullName.length < 2) {
    errors.fullName = 'Enter at least 2 characters.'
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name must be 100 characters or fewer.'
  }

  if (!city) {
    errors.city = 'City is required.'
  } else if (city.length < 2) {
    errors.city = 'Enter at least 2 characters.'
  } else if (city.length > 100) {
    errors.city = 'City must be 100 characters or fewer.'
  }

  return errors
}

export function hasErrors(errors: OnboardingErrors): boolean {
  return Boolean(errors.fullName || errors.city)
}
