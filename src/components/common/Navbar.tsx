import { Link } from 'react-router-dom'

export function Navbar() {
  return (
    <header className="site-header">
      <nav className="container" aria-label="Main navigation">
        <Link className="brand" to="/">
          BookNPlay
        </Link>
        <span>Find your game. Book your space.</span>
      </nav>
    </header>
  )
}
