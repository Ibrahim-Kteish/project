import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { logoutUser } from './store/slices/authSlice'
import { useAppDispatch } from './store/hooks'
import { useAuth } from './auth/AuthContext'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PantryPage from './pages/PantryPage'
import FavouritesPage from './pages/FavouritesPage'
import AccountPage from './pages/AccountPage'
import RecipeDetailPage from './pages/RecipeDetailPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  const { user, loading } = useAuth()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  async function handleLogout() {
    await dispatch(logoutUser())
    navigate('/')
  }

  return (
    <div className="app">
      <header className="navbar">
        <Link to="/" className="brand">
          What We Eating Today?
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Home
          </NavLink>
          <NavLink to="/pantry" className={({ isActive }) => (isActive ? 'active' : '')}>
            My Pantry
          </NavLink>
          <NavLink to="/favourites" className={({ isActive }) => (isActive ? 'active' : '')}>
            Favourites
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
              Admin
            </NavLink>
          )}
          {user ? (
            <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : '')}>
              Account
            </NavLink>
          ) : (
            <NavLink to="/login" className={({ isActive }) => (isActive ? 'active' : '')}>
              Log in
            </NavLink>
          )}
        </nav>
        {user && (
          <button className="btn-outline" onClick={handleLogout}>
            Log out
          </button>
        )}
      </header>
      <main className="main">
        {loading ? (
          <p className="muted">Loading…</p>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/pantry" element={<PantryPage />} />
            <Route path="/favourites" element={<FavouritesPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/recipes/:id" element={<RecipeDetailPage />} />
            <Route
              path="*"
              element={
                <section className="page narrow">
                  <div className="card">
                    <p className="muted">This page does not exist.</p>
                    <Link to="/" className="btn-outline">
                      Back to home
                    </Link>
                  </div>
                </section>
              }
            />
          </Routes>
        )}
      </main>
      <footer className="footer">
        <p>What We Eating Today? — cook with what you already have.</p>
      </footer>
    </div>
  )
}
