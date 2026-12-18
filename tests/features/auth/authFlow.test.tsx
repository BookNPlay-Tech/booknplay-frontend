import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { MockAuthGateway } from '../../../src/features/auth/api/mockAuthGateway'
import { authStorage } from '../../../src/features/auth/lib/authStorage'
import {
  createTestSession,
  renderRoute,
  resetTestAuth,
} from '../../helpers/authTestUtils'

afterEach(() => {
  cleanup()
  resetTestAuth()
})

async function enterCredentials(password = 'demo1234') {
  fireEvent.change(screen.getByLabelText('Username'), {
    target: { value: 'demo' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
}

async function showPhoneStep() {
  await enterCredentials()
  await screen.findByLabelText('Phone number')
}

describe('auth flow', () => {
  it('rejects invalid credentials before requesting a phone number', async () => {
    renderRoute('/login')
    expect(screen.queryByLabelText('Phone number')).toBeNull()
    await enterCredentials('wrong')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid username or password',
    )
    expect(screen.queryByText('Send OTP')).toBeNull()
  })

  it('keeps private pages closed if a restored session is rejected', async () => {
    renderRoute('/', {
      session: createTestSession(),
      gateway: new MockAuthGateway(),
    })
    expect(screen.queryByText('Play starts here.')).not.toBeInTheDocument()
    expect(await screen.findByText('Welcome back')).toBeInTheDocument()
    expect(authStorage.load()).toBeNull()
  })

  it('does not sign in when OTP verification returns no token', async () => {
    const gateway = new MockAuthGateway()
    vi.spyOn(gateway, 'verifyOtp').mockResolvedValue({
      message: 'OTP verified successfully.',
      session: null,
    })
    renderRoute('/login', { gateway })
    await showPhoneStep()
    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '9876543210' },
    })
    fireEvent.click(screen.getByText('Send OTP'))
    fireEvent.change(await screen.findByLabelText('6-digit code'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByText('Verify OTP'))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your number is verified',
    )
    expect(authStorage.load()).toBeNull()
  })

  it('shows validation errors on the login page', async () => {
    renderRoute('/login')

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continue with Google' }),
    ).toBeDisabled()
    await showPhoneStep()

    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid 10-digit mobile number.',
    )
  })

  it('signs up a new user through OTP verification and onboarding', async () => {
    const gateway = new MockAuthGateway({ resendCooldownSeconds: 0 })
    const { router } = renderRoute('/login', { gateway })
    await showPhoneStep()

    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '9876543210' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))

    expect(
      await screen.findByRole('heading', { name: 'Check your messages' }),
    ).toBeInTheDocument()
    expect(screen.getByText('+91 98765 43210')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('6-digit code'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid OTP.')

    fireEvent.change(screen.getByLabelText('6-digit code'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))

    expect(
      await screen.findByRole('heading', { name: 'Set up your profile' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Complete setup' }))
    expect(
      await screen.findByText('Full name is required.'),
    ).toBeInTheDocument()
    expect(screen.getByText('City is required.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Bishir' },
    })
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Kochi' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Complete setup' }))

    expect(
      await screen.findByRole('heading', { name: 'Play starts here.' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    expect(authStorage.load()?.user.fullName).toBe('Bishir')
    expect(authStorage.load()?.isNewUser).toBe(false)
    fireEvent.click(screen.getByText('Sign out'))
    expect(await screen.findByText('Welcome back')).toBeInTheDocument()
    expect(authStorage.load()).toBeNull()
  })

  it('sends a returning OTP user directly to home and supports resend', async () => {
    const gateway = new MockAuthGateway({
      knownPhones: ['9876543210'],
      resendCooldownSeconds: 0,
    })
    const { router } = renderRoute('/login', { gateway })
    await showPhoneStep()

    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '9876543210' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }))
    await screen.findByRole('heading', { name: 'Check your messages' })

    fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))
    expect(
      await screen.findByText('A new code has been sent.'),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('6-digit code'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))

    expect(
      await screen.findByRole('heading', { name: 'Play starts here.' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('redirects a pending new user away from home to onboarding', async () => {
    renderRoute('/', {
      session: createTestSession({ isNewUser: true }),
    })

    expect(
      await screen.findByRole('heading', { name: 'Set up your profile' }),
    ).toBeInTheDocument()
  })
})
