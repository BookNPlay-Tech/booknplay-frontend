import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import {
  createTestSession,
  renderRoute,
  resetTestAuth,
} from '../helpers/authTestUtils'

afterEach(() => {
  cleanup()
  resetTestAuth()
})

describe('public routes', () => {
  it('redirects unauthenticated visitors from home to login', async () => {
    renderRoute('/')
    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
  })

  it('renders the home page with navigation for an authenticated player', async () => {
    renderRoute('/', { session: createTestSession() })
    expect(
      await screen.findByRole('heading', { name: 'Play starts here.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'BookNPlay' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it('renders a recovery link for unknown pages', async () => {
    renderRoute('/missing-page')
    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
