import { Outlet } from 'react-router-dom'
import '../features/auth/styles/auth.css'

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-frame">
        <header className="auth-brand">
          <span className="auth-logo">BookNPlay</span>
          <p className="auth-tagline">Come out to play.</p>
        </header>
        <main className="auth-card">
          <Outlet />
        </main>
        <p className="auth-legal">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  )
}
