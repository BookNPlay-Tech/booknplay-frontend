import type { RouteObject } from 'react-router-dom'
import { createBrowserRouter } from 'react-router-dom'
import { HomePage } from '../features/home/pages/HomePage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { OnboardingRoute } from '../features/auth/components/OnboardingRoute'
import { PendingVerificationRoute } from '../features/auth/components/PendingVerificationRoute'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { PublicOnlyRoute } from '../features/auth/components/PublicOnlyRoute'
import { RegisterPage } from '../features/auth/pages/RegisterPage'
import { CompleteProfilePage } from '../features/auth/pages/CompleteProfilePage'
import { VerifyOtpPage } from '../features/auth/pages/VerifyOtpPage'
import { AuthLayout } from '../layouts/AuthLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { NotFoundPage } from '../pages/NotFoundPage'

export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      {
        path: '/login',
        element: (
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        ),
      },
      {
        path: '/verify-otp',
        element: (
          <PendingVerificationRoute>
            <VerifyOtpPage />
          </PendingVerificationRoute>
        ),
      },
      {
        path: '/register',
        element: (
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        ),
      },
      {
        path: '/complete-profile',
        element: (
          <OnboardingRoute>
            <CompleteProfilePage />
          </OnboardingRoute>
        ),
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <PublicLayout />,
        children: [{ path: '/', element: <HomePage /> }],
      },
    ],
  },
  {
    element: <PublicLayout />,
    children: [{ path: '*', element: <NotFoundPage /> }],
  },
]

export const router = createBrowserRouter(routes)
