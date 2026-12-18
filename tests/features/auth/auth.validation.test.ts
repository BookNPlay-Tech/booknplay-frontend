import { describe, expect, it } from 'vitest'
import {
  formatPhoneNumber,
  hasErrors,
  sanitizeOtpInput,
  sanitizePhoneInput,
  toE164,
  validateOnboardingProfile,
  validateOtp,
  validatePhoneNumber,
} from '../../../src/features/auth/schemas/authSchemas'

describe('auth validation', () => {
  it('sanitizes and normalizes Indian phone input', () => {
    expect(sanitizePhoneInput('+91 98765-43210')).toBe('9876543210')
    expect(sanitizePhoneInput('98765 43210')).toBe('9876543210')
    expect(toE164('9876543210')).toBe('+919876543210')
    expect(toE164('+91 98765 43210')).toBe('+919876543210')
    expect(formatPhoneNumber('+919876543210')).toBe('+91 98765 43210')
  })

  it('validates phone numbers', () => {
    expect(validatePhoneNumber('9876543210')).toBeNull()
    expect(validatePhoneNumber('')).toBe('Phone number is required.')
    expect(validatePhoneNumber('5876543210')).toBe(
      'Enter a valid 10-digit mobile number.',
    )
  })

  it('sanitizes and validates the OTP', () => {
    expect(sanitizeOtpInput('12a34567')).toBe('123456')
    expect(validateOtp('')).toBe('Enter the 6-digit code.')
    expect(validateOtp('12345')).toBe('Enter the 6-digit code.')
    expect(validateOtp('123456')).toBeNull()
  })

  it('validates onboarding profile fields', () => {
    const emptyErrors = validateOnboardingProfile({ fullName: '', city: '' })
    expect(emptyErrors).toEqual({
      fullName: 'Full name is required.',
      city: 'City is required.',
    })
    expect(hasErrors(emptyErrors)).toBe(true)

    const validErrors = validateOnboardingProfile({
      fullName: 'Bishir',
      city: 'Kochi',
    })
    expect(validErrors).toEqual({})
    expect(hasErrors(validErrors)).toBe(false)
  })
})
