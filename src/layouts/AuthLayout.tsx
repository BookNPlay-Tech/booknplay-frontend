import { Outlet, useLocation } from 'react-router-dom'
import { env } from '../config/env'
import '../features/auth/styles/auth.css'

export function AuthLayout() {
  const { pathname } = useLocation()
  const wide = pathname === '/register'

  return (
    <div className="auth-shell">
      <aside className="auth-visual" aria-label="BookNPlay sports venues">
        <img className="auth-visual-image" src={env.authHeroUrl} alt="" />
        <div className="auth-visual-shade" aria-hidden="true" />
        <div className="auth-visual-inner">
          <header className="auth-visual-brand">
            <span className="auth-mark" aria-hidden="true">
              B
            </span>
            <div>
              <span className="auth-logo">BookNPlay</span>
              <p className="auth-tagline">Come out to play.</p>
            </div>
          </header>

          <div className="auth-visual-copy">
            <p className="auth-kicker">Book. Play. Compete.</p>
            <h2>Your next game starts here.</h2>
            <p>
              Find courts, fill your team, and challenge players around you.
            </p>
            <ul className="auth-visual-stats" aria-label="BookNPlay highlights">
              <li>
                <strong>500+</strong>
                <span>Venues</span>
              </li>
              <li>
                <strong>24/7</strong>
                <span>Booking</span>
              </li>
              <li>
                <strong>1 tap</strong>
                <span>To play</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      <main className={`auth-panel${wide ? ' auth-panel-wide' : ''}`}>
        <div className={`auth-frame${wide ? ' auth-frame-wide' : ''}`}>
          <header className="auth-brand auth-brand-compact">
            <span className="auth-mark" aria-hidden="true">
              B
            </span>
            <div>
              <span className="auth-logo">BookNPlay</span>
              <p className="auth-tagline">Come out to play.</p>
            </div>
          </header>
          <div className="auth-card">
            <Outlet />
          </div>
          <p className="auth-legal">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </main>
    </div>
  )
}
