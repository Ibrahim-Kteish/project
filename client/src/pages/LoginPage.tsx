import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginUser } from '../store/slices/authSlice'
import { useAppDispatch } from '../store/hooks'
import { asApiFailure } from '../api/client'

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await dispatch(loginUser({ username, password })).unwrap()
      navigate('/')
    } catch (err) {
      setError(asApiFailure(err).message)
    }
  }

  return (
    <section className="page narrow">
      <h1>Log in</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label>
          Username
          <input value={username} onChange={e => setUsername(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn-primary">
          Log in
        </button>
        <p className="muted">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </section>
  )
}
