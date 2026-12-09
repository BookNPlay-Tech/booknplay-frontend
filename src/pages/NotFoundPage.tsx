import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="welcome">
      <h1>Page not found</h1>
      <p>We couldn't find that page.</p>
      <Link to="/">Back to home</Link>
    </section>
  )
}
