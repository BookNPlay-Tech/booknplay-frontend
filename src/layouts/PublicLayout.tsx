import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/common/Navbar'

export function PublicLayout() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="container">
        <Outlet />
      </main>
    </>
  )
}
