import { useEffect, useState } from 'react'
import './App.css'

const studentSections = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'profile', label: 'My Profile', icon: '◫' },
  { id: 'courses', label: 'Courses', icon: '▦' },
  { id: 'subjects', label: 'Subjects', icon: '▤' },
  { id: 'results', label: 'Results', icon: '▧' },
  { id: 'schedule', label: 'Schedule', icon: '◷' },
]

const demoStudent = {
  fullName: 'Jordan Lee',
  enrollmentId: 'DEMO-2026',
  email: 'jordan.lee@example.edu',
}

const demoSubjects = [
  { name: 'Introduction to Computing', code: 'CS101', instructor: 'Dr. Morgan', schedule: 'Mon, 10:00 AM' },
  { name: 'Applied Mathematics', code: 'MATH120', instructor: 'Prof. Rivera', schedule: 'Tue, 1:00 PM' },
  { name: 'Academic Writing', code: 'ENG105', instructor: 'Dr. Chen', schedule: 'Thu, 9:00 AM' },
]

const demoResults = [
  { subject: 'Introduction to Computing', assessment: 'Midterm exam', grade: 'A-', status: 'Published' },
  { subject: 'Applied Mathematics', assessment: 'Quiz 1', grade: 'B+', status: 'Published' },
  { subject: 'Academic Writing', assessment: 'Essay 1', grade: 'A', status: 'Published' },
]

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

function StudentProfileCard({ student, initials, studentName }) {
  return (
    <section className="student-profile-card" aria-labelledby="profile-title">
      <div className="profile-cover">
        <span className="cover-pattern pattern-one" />
        <span className="cover-pattern pattern-two" />
      </div>
      <div className="profile-card-body">
        <div className="profile-avatar" aria-label={`${studentName} profile picture`}>
          {initials}
          <span className="online-dot" aria-label="Active" />
        </div>
        <div className="profile-heading">
          <div>
            <p className="eyebrow">STUDENT PROFILE</p>
            <h2 id="profile-title">{studentName}</h2>
          </div>
        </div>

        <dl className="profile-details">
          <div>
            <dt>Enrollment ID</dt>
            <dd>{student.enrollmentId}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{student.email}</dd>
          </div>
          <div>
            <dt>Account status</dt>
            <dd><span className="status-badge">Active student</span></dd>
          </div>
          <div>
            <dt>Portal access</dt>
            <dd>Student services</dd>
          </div>
        </dl>
      </div>
    </section>
  )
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
  const [activeSection, setActiveSection] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const studentName = student?.fullName || student?.name || 'Student';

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
      setActiveSection('dashboard')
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
    setActiveSection('dashboard')
    setMobileMenuOpen(false)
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
    
    const initials = studentName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name[0])
      .join('')
      .toUpperCase();
    const activeLabel = studentSections.find((section) => section.id === activeSection)?.label || 'Dashboard'

    return (
      <main className="profile-page">
        <aside className={`profile-sidebar${mobileMenuOpen ? ' menu-open' : ''}`}>
          <div className="brand profile-brand">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            <span>Student Portal</span>
          </div>

          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="student-navigation"
            onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
          >
            <span />
            <span />
            <span />
          </button>

          <button
            className="sidebar-student"
            type="button"
            onClick={() => setActiveSection('profile')}
            aria-label={`Open ${studentName}'s profile`}
          >
            <span className="sidebar-student-avatar" aria-hidden="true">
              <svg viewBox="0 0 48 48" role="img">
                <circle cx="24" cy="24" r="24" fill="#e7e4f6" />
                <path d="M10 44c1.7-8.3 6.8-12.5 14-12.5S36.3 35.7 38 44" fill="#7770b6" />
                <path d="M15.5 19.8c0-6.1 3.4-10.3 8.5-10.3s8.5 4.2 8.5 10.3-3.8 10-8.5 10-8.5-3.9-8.5-10Z" fill="#d99d78" />
                <path d="M14.8 19.6c.4-7.7 4.4-12 10.1-11.4 4.8.5 7.7 4.2 7.3 10.2-2.7-.5-5.3-2.3-6.8-4.1-1.6 2.8-5.9 4.9-10.6 5.3Z" fill="#3c3547" />
              </svg>
            </span>
            <span className="sidebar-student-copy">
              <strong>{studentName}</strong>
              <small>{student.enrollmentId}</small>
            </span>
          </button>

          <nav id="student-navigation" className={`profile-nav${mobileMenuOpen ? ' is-open' : ''}`} aria-label="Student profile navigation">
            {studentSections.map((section) => (
              <button
                key={section.id}
                className={`profile-nav-item${activeSection === section.id ? ' active' : ''}`}
                type="button"
                onClick={() => {
                  setActiveSection(section.id)
                  setMobileMenuOpen(false)
                }}
                aria-current={activeSection === section.id ? 'page' : undefined}
              >
                <span aria-hidden="true">{section.icon}</span>
                {section.label}
              </button>
            ))}
          </nav>

          <button className="sidebar-sign-out" type="button" onClick={handleLogout} disabled={busy}>
            <span aria-hidden="true">↪</span>
            {isDemo ? 'Exit demo' : busy ? 'Signing out…' : 'Sign out'}
          </button>
        </aside>

        <section className="profile-content">
          <header className="profile-topbar">
            <div>
              <p className="eyebrow">{activeSection === 'dashboard' ? 'STUDENT DASHBOARD' : 'STUDENT PORTAL'}</p>
              <h1>{activeSection === 'dashboard'? `Welcome back, ${(student.fullName || student.name || 'Student').split(/\s+/)[0]}!`: activeLabel}</h1>
            </div>
            <div className="topbar-profile">
              <button
                className="topbar-avatar"
                type="button"
                onClick={() => setActiveSection('profile')}
                aria-label={`Open ${studentName}'s profile`}
              >
                {initials}
              </button>
            </div>
          </header>

          {isDemo && (
            <p className="demo-notice" role="status">
              <strong>Demo account</strong>
              <span>You’re viewing sample student data. No changes are saved.</span>
            </p>
          )}

          {error && <p className="form-message error profile-error" role="alert">{error}</p>}

          {activeSection === 'dashboard' && (
            <div className="profile-grid">
              <StudentProfileCard student={student} initials={initials} studentName={studentName} />
              <aside className="profile-overview" aria-label="Student information">
                <button className="overview-card overview-link" type="button" onClick={() => setActiveSection('results')}>
                  <span className="overview-icon" aria-hidden="true">▧</span>
                  <span>
                    <strong>Results</strong>
                    <small>View your academic results</small>
                  </span>
                  <span className="overview-arrow" aria-hidden="true">→</span>
                </button>
                <button className="overview-card overview-link" type="button" onClick={() => setActiveSection('subjects')}>
                  <span className="overview-icon" aria-hidden="true">▤</span>
                  <span>
                    <strong>Subjects</strong>
                    <small>Explore your subjects</small>
                  </span>
                  <span className="overview-arrow" aria-hidden="true">→</span>
                </button>
              </aside>
            </div>
          )}

          {activeSection === 'profile' && (
            <div className="single-section">
              <StudentProfileCard student={student} initials={initials} studentName={studentName}/>
            </div>
          )}

          {activeSection === 'results' && (
            <section className="data-section" aria-labelledby="results-title">
              <header className="data-section-header">
                <div>
                  <p className="eyebrow">ACADEMIC RECORD</p>
                  <h2 id="results-title">Your results</h2>
                  <p>Review grades and assessment results published for your courses.</p>
                </div>
              </header>
              <div className="records-table-wrap">
                <table className="records-table">
                  <thead><tr><th>Subject</th><th>Assessment</th><th>Grade</th><th>Status</th></tr></thead>
                  <tbody>
                    {isDemo
                      ? demoResults.map((result) => (
                        <tr className="demo-record" key={`${result.subject}-${result.assessment}`}>
                          <td>{result.subject}</td><td>{result.assessment}</td><td>{result.grade}</td><td><span className="status-badge">{result.status}</span></td>
                        </tr>
                      ))
                      : <tr><td colSpan="4"><div className="empty-state"><span aria-hidden="true">▧</span><strong>No results available yet</strong><p>Published results will appear here.</p></div></td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeSection === 'subjects' && (
            <section className="data-section" aria-labelledby="subjects-title">
              <header className="data-section-header">
                <div>
                  <p className="eyebrow">LEARNING</p>
                  <h2 id="subjects-title">Your subjects</h2>
                  <p>See the subjects you are currently enrolled in.</p>
                </div>
              </header>
              <div className="records-table-wrap">
                <table className="records-table">
                  <thead><tr><th>Subject</th><th>Subject code</th><th>Instructor</th><th>Schedule</th></tr></thead>
                  <tbody>
                    {isDemo
                      ? demoSubjects.map((subject) => (
                        <tr className="demo-record" key={subject.code}>
                          <td>{subject.name}</td><td>{subject.code}</td><td>{subject.instructor}</td><td>{subject.schedule}</td>
                        </tr>
                      ))
                      : <tr><td colSpan="4"><div className="empty-state"><span aria-hidden="true">▤</span><strong>No subjects available yet</strong><p>Your enrolled subjects will appear here.</p></div></td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeSection === 'courses' && (
            <section className="data-section" aria-labelledby="courses-title">
              <header className="data-section-header">
                <div>
                  <p className="eyebrow">LEARNING</p>
                  <h2 id="courses-title">Your courses</h2>
                  <p>Course information and enrollment details will be available here.</p>
                </div>
              </header>
              <div className="empty-state standalone-empty"><span aria-hidden="true">▦</span><strong>No courses available yet</strong><p>Your courses will appear here when they are added to your student account.</p></div>
            </section>
          )}

          {activeSection === 'schedule' && (
            <section className="data-section" aria-labelledby="schedule-title">
              <header className="data-section-header">
                <div>
                  <p className="eyebrow">STUDENT PLANNER</p>
                  <h2 id="schedule-title">Your schedule</h2>
                  <p>Classes and upcoming student events will appear here.</p>
                </div>
              </header>
              <div className="empty-state standalone-empty"><span aria-hidden="true">◷</span><strong>No scheduled items yet</strong><p>Your schedule is empty for now.</p></div>
            </section>
          )}
        </section>
      </main>
    )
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
