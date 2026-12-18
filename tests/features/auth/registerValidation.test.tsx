import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { renderRoute, resetTestAuth } from '../../helpers/authTestUtils'

afterEach(() => {
  cleanup()
  resetTestAuth()
})

describe('registration validation', () => {
  it('shows placeholders and validates every registration field', async () => {
    renderRoute('/register')

    expect(
      screen.getByPlaceholderText('Enter your full name'),
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Choose a username')).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('At least 12 characters'),
    ).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('Re-enter your password'),
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText('98765 43210')).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('Where do you play?'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))

    expect(
      await screen.findByText('Full name is required.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Username is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(screen.getByText('Confirm your password.')).toBeInTheDocument()
    expect(screen.getByText('Phone number is required.')).toBeInTheDocument()
    expect(screen.getByText('City is required.')).toBeInTheDocument()
  })

  it('validates username, password and confirmation rules', async () => {
    renderRoute('/register')

    fireEvent.change(screen.getByPlaceholderText('Enter your full name'), {
      target: { value: 'Bishir' },
    })
    fireEvent.change(screen.getByPlaceholderText('Choose a username'), {
      target: { value: 'ab' },
    })
    fireEvent.change(screen.getByPlaceholderText('At least 12 characters'), {
      target: { value: 'short' },
    })
    fireEvent.change(screen.getByPlaceholderText('Re-enter your password'), {
      target: { value: 'different' },
    })
    fireEvent.change(screen.getByPlaceholderText('98765 43210'), {
      target: { value: '12345' },
    })
    fireEvent.change(screen.getByPlaceholderText('Where do you play?'), {
      target: { value: 'Kochi' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))

    expect(
      await screen.findByText(
        'Use 3–40 letters, numbers, dots, underscores or hyphens.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Use at least 12 characters for your password.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(
      screen.getByText('Enter a valid 10-digit mobile number.'),
    ).toBeInTheDocument()
  })

  it('starts OTP verification for a valid registration', async () => {
    renderRoute('/register')

    fireEvent.change(screen.getByPlaceholderText('Enter your full name'), {
      target: { value: 'Bishir' },
    })
    fireEvent.change(screen.getByPlaceholderText('Choose a username'), {
      target: { value: 'bishir_01' },
    })
    fireEvent.change(screen.getByPlaceholderText('At least 12 characters'), {
      target: { value: 'A long test password' },
    })
    fireEvent.change(screen.getByPlaceholderText('Re-enter your password'), {
      target: { value: 'A long test password' },
    })
    fireEvent.change(screen.getByPlaceholderText('98765 43210'), {
      target: { value: '9876543210' },
    })
    fireEvent.change(screen.getByPlaceholderText('Where do you play?'), {
      target: { value: 'Kochi' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))

    expect(
      await screen.findByRole('heading', { name: 'Check your messages' }),
    ).toBeInTheDocument()
  })
})
