import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '../../src/app/AppProviders'
import { routes } from '../../src/app/router'

afterEach(() => {
  cleanup()
})

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('public routes', () => {
  it('renders the home page with navigation', async () => {
    renderRoute('/')
    expect(
      await screen.findByRole('heading', { name: 'Play starts here.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'BookNPlay' })).toHaveAttribute(
      'href',
      '/',
    )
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
