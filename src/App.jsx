import { useEffect, useState } from 'react'
import './App.css'
import UniversityPortal from './university/UniversityPortal.jsx'

const demoStudent = {
  fullName: 'Jordan Lee',
  enrollmentId: 'DEMO-2026',
  email: 'jordan.lee@example.edu',
  role: 'student',
  phone: '+1 (415) 555-0142',
  department: 'Computer Science',
  semester: 'Semester 4',
  division: 'A',
  year: '2025–26',
  admission: 'Aug 18, 2024',
}

function isDemoHistoryEntry() {
  return window.location.pathname === '/dashboard' && window.history.state?.demo === true
}

async function readApiJson(response) {
  const body = await response.text()
  if (!body.trim()) {
    throw new Error(`The sign-in API returned an empty response (HTTP ${response.status}). Make sure \`npm run dev:api\` is running.`)
  }

  let data
  try {
    data = JSON.parse(body)
  } catch {
    throw new Error('The sign-in API returned an invalid response. Make sure `npm run dev:api` is running.')
  }

  if (!response.ok) throw new Error(data.error || 'Sign-in failed. Please try again.')
  if (!data || !data.student) {
    throw new Error('The sign-in API response did not include student details. Check the API response.')
  }
  return data
}

function App() {
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [isDemo, setIsDemo] = useState(isDemoHistoryEntry)
  const [student, setStudent] = useState(() => (isDemoHistoryEntry() ? demoStudent : null))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [route, setRoute] = useState(() => (
    window.location.pathname === '/dashboard' ? '/dashboard' : '/login'
  ))
  const [restoringSession, setRestoringSession] = useState(() => (
    window.location.pathname === '/dashboard' && !isDemoHistoryEntry()
  ))

  function navigate(path, { replace = false, demo = false } = {}) {
    const state = demo ? { demo: true } : {}
    if (window.location.pathname !== path || window.history.state?.demo !== demo) {
      if (replace) window.history.replaceState(state, '', path)
      else window.history.pushState(state, '', path)
    }
    setRoute(path)
  }

  useEffect(() => {
    const currentPath = window.location.pathname
    const safePath = currentPath === '/dashboard' ? '/dashboard' : '/login'
    if (currentPath !== safePath) {
      window.history.replaceState({}, '', safePath)
    }

    function handlePopState() {
      const path = window.location.pathname
      const nextRoute = path === '/dashboard' ? '/dashboard' : '/login'
      if (path !== nextRoute) window.history.replaceState({}, '', nextRoute)
      const demoEntry = nextRoute === '/dashboard' && window.history.state?.demo === true
      setIsDemo(demoEntry)
      setStudent(demoEntry ? demoStudent : null)
      setRestoringSession(nextRoute === '/dashboard' && !demoEntry)
      setRoute(nextRoute)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (route !== '/dashboard' || student || isDemo) {
      return
    }

    const controller = new AbortController()

    async function restoreSession() {
      try {
        const response = await fetch('/api/auth/session', { signal: controller.signal })
        if (controller.signal.aborted) return

        if (response.status === 401) {
          setError('')
          window.history.replaceState({}, '', '/login')
          setRoute('/login')
          return
        }

        const data = await readApiJson(response)
        if (controller.signal.aborted) return
        setIsDemo(false)
        setStudent(data.student)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error
            ? requestError.message
            : 'Could not restore your sign-in session. Please try again.')
          window.history.replaceState({}, '', '/login')
          setRoute('/login')
        }
      } finally {
        if (!controller.signal.aborted) setRestoringSession(false)
      }
    }

    restoreSession()
    return () => controller.abort()
  }, [route, student, isDemo])

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const formData = new FormData(event.currentTarget)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: formData.get('identifier'),
          password: formData.get('password'),
          remember,
        }),
      })
      const data = await readApiJson(response)
      setRestoringSession(false)
      setIsDemo(false)
      setStudent(data.student)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Could not connect to the sign-in service. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    if (isDemo) {
      setIsDemo(false)
      setStudent(null)
      navigate('/login', { replace: true })
      return
    }

    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error('Could not sign out. Please try again.')
      setStudent(null)
      navigate('/login', { replace: true })
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function handleExploreDemo() {
    setError('')
    setRestoringSession(false)
    setStudent(demoStudent)
    setIsDemo(true)
    navigate('/dashboard', { demo: true })
  }

  if (restoringSession && route === '/dashboard' && !student) {
    return (
      <main className="session-loading" role="status" aria-live="polite">
        <span className="session-loading-indicator" aria-hidden="true" />
        <p>Restoring your session…</p>
      </main>
    )
  }

  if (student && route === '/dashboard') {
    return <UniversityPortal student={student} isDemo={isDemo} onSignOut={handleLogout} busy={busy} />
  }

  return (
    <main className="login-page">
      <section className="login-panel" aria-labelledby="login-title">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>Student Portal</span>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
            <header>
              <p className="eyebrow">WELCOME BACK</p>
              <h1 id="login-title">Sign in to your account</h1>
              <p>Enter your details to access the student portal.</p>
            </header>

            <label className="field">
              <span>Enrollment ID or email</span>
              <input type="text" name="identifier" placeholder="Enter your enrollment ID or email" autoComplete="username" required />
            </label>

            <label className="field">
              <span>Password</span>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="form-options">
              <label className="remember">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <span className="custom-check" aria-hidden="true">✓</span>
                Remember me
              </label>
              <a href="#forgot-password">Forgot password?</a>
            </div>

            {error && <p className="form-message error" role="alert">{error}</p>}
            <button className="sign-in" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <span>→</span>
            </button>
            <button className="demo-button" type="button" onClick={handleExploreDemo}>
              <span aria-hidden="true">◉</span>
              Explore Demo Account
            </button>
        </form>

        <p className="support">Need help? <a href="#support">Contact support</a></p>
      </section>

      <section className="visual-panel" aria-label="Student campus illustration">
        <div className="shape shape-one" />
        <div className="shape shape-two" />
        <div className="shape shape-three" />
        <div className="illustration-card">
          <div className="window">
            <span className="sun" />
            <span className="cloud cloud-one" />
            <span className="cloud cloud-two" />
            <span className="building building-left" />
            <span className="building building-right" />
            <span className="path" />
            <span className="tree tree-one" />
            <span className="tree tree-two" />
          </div>
        </div>
        <div className="visual-copy">
          <p>LEARN • GROW • SUCCEED</p>
          <h2>Your journey starts here.</h2>
        </div>
      </section>
    </main>
  )
}

export default App
