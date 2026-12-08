import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../store/slices/authSlice'
import { useAppDispatch } from '../store/hooks'
import { asApiFailure } from '../api/client'

// Mirrors the backend registration rules in server/src/validation/auth.ts:
// 3–50 characters (trimmed), letters/numbers/spaces/dot/hyphen/underscore only,
// and a 6–100 character password.
const usernamePattern = /^[\p{L}\p{N}_.\- ]+$/u

function validationProblems(username: string, password: string, confirmPassword: string): string[] {
  const trimmed = username.trim()
  const problems: string[] = []
  if (!trimmed) {
    problems.push('Username is required')
  } else {
    if (trimmed.length < 3) problems.push('Username needs at least 3 characters')
    if (trimmed.length > 50) problems.push('Username needs at most 50 characters')
    if (!usernamePattern.test(trimmed)) {
      problems.push('Username may only contain letters, numbers, spaces, dots, hyphens and underscores')
    }
  }
  if (!password) {
    problems.push('Password is required')
  } else {
    if (password.length < 6) problems.push('Password needs at least 6 characters')
    if (password.length > 100) problems.push('Password needs at most 100 characters')
  }
  if (!confirmPassword) {
    problems.push('Please confirm your password')
  } else if (password && confirmPassword !== password) {
    problems.push('Passwords do not match')
  }
  return problems
}

function friendlyError(message: string): string {
  if (message === 'Failed to fetch' || message.includes('NetworkError')) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return message
}

export default function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const problems = validationProblems(username, password, confirmPassword)
    if (problems.length > 0) {
      setError(problems.join(' '))
      return
    }
    setSubmitting(true)
    try {
      await dispatch(registerUser({ username: username.trim(), password })).unwrap()
      navigate('/')
    } catch (err) {
      setError(friendlyError(asApiFailure(err).message))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page narrow">
      <h1>Create an account</h1>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <label>
          Username
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoComplete="username"
            disabled={submitting}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            disabled={submitting}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            disabled={submitting}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
        <p className="muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
        <p className="muted">
          Your pantry starts pre-stocked with the basics: water, salt and black pepper.
        </p>
      </form>
    </section>
  )
}
