import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth'

export function Navbar() {
  const navigate = useNavigate()
  const { status, user, signOut } = useAuth()

  const handleSignOut = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <header className="site-header">
      <nav className="container" aria-label="Main navigation">
        <Link className="brand" to="/">
          BookNPlay
        </Link>
        {status === 'authenticated' && user ? (
          <div className="nav-actions">
            <span className="nav-user">
              {user.fullName || user.email || 'Player'}
            </span>
            <button
              type="button"
              className="nav-sign-out"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        ) : (
          <span>Find your game. Book your space.</span>
        )}
      </nav>
    </header>
  )
}
