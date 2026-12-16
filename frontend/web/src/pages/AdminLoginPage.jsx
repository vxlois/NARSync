import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { ADMIN_CREDENTIALS, ROLE_DEFINITIONS } from '../services/adminData'
import { useAdmin } from '../contexts/AdminContext'
import { useToast } from '../contexts/ToastContext'
import Avatar from '../components/Avatar'
import { STUDENT_APP_URL } from '../config/apps'

const DEFAULT_ROLE = 'coordinator'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAdmin()
  const { toast } = useToast()
  const [role, setRole] = useState(DEFAULT_ROLE)
  const [email, setEmail] = useState(ROLE_DEFINITIONS[DEFAULT_ROLE].email)
  const [password, setPassword] = useState(ADMIN_CREDENTIALS[DEFAULT_ROLE].password)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    document.body.classList.add('admin-mode')
    return () => {
      document.body.classList.remove('admin-mode')
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const selectRole = (nextRole) => {
    if (!ROLE_DEFINITIONS[nextRole]) return
    setRole(nextRole)
    setEmail(ROLE_DEFINITIONS[nextRole].email)
    setPassword(ADMIN_CREDENTIALS[nextRole].password)
    setError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter both your email address and password to continue.')
      return
    }

    setLoading(true)
    timerRef.current = window.setTimeout(() => {
      try {
        login({ role, email, password })
        toast(`Signed in as ${ROLE_DEFINITIONS[role].label}.`, 'success')
        navigate(location.state?.from || '/admin', { replace: true })
      } catch (loginError) {
        setError(loginError.message)
        setLoading(false)
      }
    }, 650)
  }

  return (
    <div className="admin-app adm-login-app">
      <div className="adm-login">
        <aside className="adm-login__aside">
          <img
            src="/narsync-logo-straight-dark.svg"
            alt="NARSync"
            className="adm-login__logo"
          />

          <div className="adm-login__intro">
            <p className="adm-login__eyebrow">RLE attendance monitoring</p>
            <h1>Clinical duty oversight in one workspace.</h1>
            <p>
              Review student attendance, manage schedules and groups, and keep every
              clinical rotation accountable.
            </p>
          </div>

          <ul className="adm-login__points">
            <li>
              <Check size={15} aria-hidden="true" />
              Attendance records and verified duty evidence
            </li>
            <li>
              <Check size={15} aria-hidden="true" />
              Group, schedule, and clinical location management
            </li>
            <li>
              <Check size={15} aria-hidden="true" />
              Reports and CSV exports for RLE oversight
            </li>
          </ul>

          <p className="adm-login__school">Bicol University Polangui · College of Nursing</p>
        </aside>

        <main className="adm-login__main">
          <div className="adm-login__card">
            <img
              src="/narsync-logo-straight-dark.svg"
              alt="NARSync"
              className="adm-login__mobile-logo"
            />
            <div className="adm-login__head">
              <span className="adm-login__badge">
                <ShieldCheck size={14} aria-hidden="true" />
                Authorized personnel
              </span>
              <h2>Sign in to the dashboard</h2>
              <p>Use your assigned RLE Coordinator or Department Head account.</p>
            </div>

            <form className="adm-login__form" onSubmit={handleSubmit} noValidate>
              <div className="adm-login__role-group" role="radiogroup" aria-label="Account role">
                <p className="adm-login__label">Account role</p>
                {Object.values(ROLE_DEFINITIONS).map((roleOption) => {
                  const selected = roleOption.id === role
                  return (
                    <button
                      type="button"
                      key={roleOption.id}
                      role="radio"
                      aria-checked={selected}
                      className={`adm-role-option ${selected ? 'is-selected' : ''}`.trim()}
                      onClick={() => selectRole(roleOption.id)}
                    >
                      <Avatar name={roleOption.name} size="md" />
                      <span>
                        <strong>{roleOption.label}</strong>
                        <small>{roleOption.scope}</small>
                      </span>
                      {selected ? (
                        <span className="adm-role-option__check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      ) : (
                        <span className="adm-role-option__switch">Select</span>
                      )}
                    </button>
                  )
                })}
              </div>

              <label className="adm-field">
                <span>Email address</span>
                <div className="adm-login__control">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@bup.edu.ph"
                    autoComplete="username"
                  />
                </div>
              </label>

              <label className="adm-field">
                <span>Password</span>
                <div className="adm-login__control">
                  <LockKeyhole size={16} aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="adm-login__toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <p className="adm-form-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="adm-btn adm-btn--primary adm-login__submit"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Sign in'}
                {!loading && <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </form>

            <div className="adm-login__footer">
              <a href={STUDENT_APP_URL}>
                <GraduationCap size={15} aria-hidden="true" />
                Open student app
              </a>
              <span>Session access for authorized personnel only.</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
