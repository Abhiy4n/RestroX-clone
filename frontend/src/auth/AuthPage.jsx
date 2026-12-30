import { useEffect, useState } from 'react'
import { apiRequest, getCsrfCookie } from './api.js'
import PhoneCountryInput from './PhoneCountryInput.jsx'
import Dashboard from '../dashboard/Dashboard.jsx'
import { PageSpinner } from '../ui/Spinner.jsx'
import { SubmitButton } from '../ui/components.jsx'
import { useTheme } from '../ui/theme.js'
import loginIllustration from '../assets/login.svg'
import './auth.css'

const oauthMessages = {
  link_required: 'That Google email already has an account. Sign in with that account, then connect Google from your account page.',
  linked: 'Google sign-in is now connected to your account.',
  login_required: 'Sign in first, then connect your Google account.',
  email_in_use: 'That Google email belongs to another account. Sign in to that account before linking.',
  account_already_linked: 'That Google account is already connected to another user.',
  provider_already_linked: 'A Google account is already connected to this user.',
  unverified_email: 'Google did not provide a verified email address. Use another sign-in method.',
  failed: 'Google sign-in could not be completed. Please try again.',
}

const emptyForm = {
  name: '',
  email: '',
  phone_e164: '',
  phone_country_iso2: 'NP',
  password: '',
  password_confirmation: '',
}

const copy = {
  login: { title: 'Welcome back', subtitle: 'Sign in to your sandbox workspace.', submit: 'Log in' },
  register: { title: 'Create your account', subtitle: 'Start testing payments with virtual money.', submit: 'Sign up' },
  forgot: { title: 'Reset your password', subtitle: 'We’ll email a secure reset link if an account exists.', submit: 'Send reset link' },
  reset: { title: 'Choose a new password', subtitle: 'Enter your new password below.', submit: 'Reset password' },
}

const rememberedAccountKey = 'restro.rememberedAccount'
const googleRememberKey = 'restro.rememberGoogle'

function readRememberedAccount() {
  try {
    const account = JSON.parse(window.localStorage.getItem(rememberedAccountKey))

    return account
      && typeof account.email === 'string'
      && ['google', 'password'].includes(account.method)
      ? account
      : null
  } catch {
    return null
  }
}

function saveRememberedAccount(user, method) {
  window.localStorage.setItem(rememberedAccountKey, JSON.stringify({
    name: user.name,
    email: user.email,
    method,
  }))
}

export default function AuthPage() {
  const [theme, toggleTheme] = useTheme()
  const [rememberedAccount, setRememberedAccount] = useState(readRememberedAccount)
  const [user, setUser] = useState(null)
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [remember, setRemember] = useState(Boolean(rememberedAccount))
  const [showPassword, setShowPassword] = useState(false)
  const [resetToken, setResetToken] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthStatus = params.get('oauth')
    const passwordResetToken = params.get('reset_token')

    if (passwordResetToken) {
      setMode('reset')
      setResetToken(passwordResetToken)
      setForm((current) => ({ ...current, email: params.get('email') || '' }))
      window.history.replaceState({}, '', window.location.pathname)
    }

    if (oauthStatus) {
      setMessage(oauthMessages[oauthStatus] || 'Google sign-in returned. Refresh your account status if needed.')
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`)
    }

    apiRequest('/api/user')
      .then((result) => {
        setUser(result.user)

        if (oauthStatus === 'success' && window.localStorage.getItem(googleRememberKey) === 'true') {
          saveRememberedAccount(result.user, 'google')
          setRememberedAccount({ name: result.user.name, email: result.user.email, method: 'google' })
        }
      })
      .catch(() => setUser(null))
      .finally(() => {
        window.localStorage.removeItem(googleRememberKey)
        setLoading(false)
      })
  }, [])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
  }

  function updatePhone(phone, countryIso2) {
    setForm((current) => ({
      ...current,
      phone_e164: phone,
      phone_country_iso2: countryIso2,
    }))
    setFieldErrors((current) => ({
      ...current,
      phone_e164: undefined,
      phone_country_iso2: undefined,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    setFieldErrors({})

    try {
      await getCsrfCookie()
      const hasPhoneNumber = Boolean(form.phone_e164)
      const body = mode === 'register'
        ? {
            ...form,
            phone_e164: hasPhoneNumber ? form.phone_e164 : null,
            phone_country_iso2: hasPhoneNumber ? form.phone_country_iso2 : null,
          }
        : mode === 'login'
          ? { email: form.email, password: form.password, remember }
          : mode === 'forgot'
            ? { email: form.email }
            : { token: resetToken, email: form.email, password: form.password, password_confirmation: form.password_confirmation }
      const endpoint = {
        register: '/api/register',
        login: '/api/login',
        forgot: '/api/forgot-password',
        reset: '/api/reset-password',
      }[mode]
      const result = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (mode === 'register') {
        setMessage(result.message)
        setForm({ ...emptyForm, email: form.email })
        setMode('login')
      } else if (mode === 'login') {
        if (remember) {
          saveRememberedAccount(result.user, 'password')
          setRememberedAccount({ name: result.user.name, email: result.user.email, method: 'password' })
        } else {
          window.localStorage.removeItem(rememberedAccountKey)
          setRememberedAccount(null)
        }
        setUser(result.user)
      } else {
        setMessage(result.message)
        setForm({ ...emptyForm, email: form.email })
        setMode('login')
        setResetToken('')
      }
    } catch (error) {
      setFieldErrors(error.fields || {})
      setMessage(error.fields ? '' : error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function logout() {
    setSubmitting(true)

    try {
      await getCsrfCookie()
      await apiRequest('/api/logout', { method: 'POST' })
      setUser(null)
      setForm(emptyForm)
      setMessage('You have been signed out.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setShowPassword(false)
    setMessage('')
    setFieldErrors({})
  }

  function continueWithGoogle() {
    window.localStorage.setItem(googleRememberKey, String(remember))

    if (!remember) {
      window.localStorage.removeItem(rememberedAccountKey)
      setRememberedAccount(null)
    }
  }

  if (loading) {
    return <PageSpinner label="Loading your account" />
  }

  if (user) {
    return <Dashboard user={user} theme={theme} onToggleTheme={toggleTheme} onLogout={logout} isLoggingOut={submitting} />
  }

  const { title, subtitle, submit: submitLabel } = copy[mode]

  return (
    <main className="auth">
      <div className="auth__art" aria-hidden="true">
        <span className="auth__brand"><span className="brand-mark">R</span>Restro Gateway</span>
        <img src={loginIllustration} alt="" />
      </div>

      <section className="auth__panel" aria-labelledby="auth-title">
        <div className="auth__content" key={mode}>
          <header>
            <h1 id="auth-title">{title}</h1>
            <p>{subtitle}</p>
          </header>

          {mode === 'login' && rememberedAccount && (
            <button
              className="last-account"
              type="button"
              onClick={() => {
                if (rememberedAccount.method === 'google') {
                  continueWithGoogle()
                  window.location.assign('/auth/google/redirect?remember=1')
                } else {
                  setForm((current) => ({ ...current, email: rememberedAccount.email }))
                  document.getElementById('password')?.focus()
                }
              }}
            >
              <span className="avatar" aria-hidden="true">{rememberedAccount.name?.[0] || rememberedAccount.email[0]}</span>
              <span className="last-account__copy">
                <strong>{rememberedAccount.email}</strong>
                <small>{rememberedAccount.method === 'google' ? 'Google account' : 'Email account'}</small>
              </span>
              <span className="chip">Last used</span>
            </button>
          )}

          <form className="auth__form" onSubmit={submit} noValidate>
            {mode === 'register' && (
              <Field label="Full name" name="name" value={form.name} onChange={updateField} error={fieldErrors.name?.[0]} autoComplete="name" />
            )}
            <Field label="Email" name="email" type="email" value={form.email} onChange={updateField} error={fieldErrors.email?.[0]} autoComplete="email" />
            {mode === 'register' && (
              <PhoneCountryInput
                value={form.phone_e164}
                onChange={updatePhone}
                error={fieldErrors.phone_e164?.[0] || fieldErrors.phone_country_iso2?.[0]}
              />
            )}
            {mode !== 'forgot' && <Field
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={updateField}
              error={fieldErrors.password?.[0]}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              trailing={(
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <EyeIcon crossed={!showPassword} />
                </button>
              )}
            />}
            {['register', 'reset'].includes(mode) && (
              <Field label="Confirm password" name="password_confirmation" type="password" value={form.password_confirmation} onChange={updateField} error={fieldErrors.password_confirmation?.[0]} autoComplete="new-password" />
            )}

            {mode === 'login' && (
              <div className="auth__options">
                <label>
                  <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                  Remember me
                </label>
                <button className="text-link" type="button" onClick={() => changeMode('forgot')}>Forgot password?</button>
              </div>
            )}

            {message && <p className="auth__notice" role="alert">{message}</p>}

            <SubmitButton busy={submitting} busyLabel="Please wait…">{submitLabel}</SubmitButton>
          </form>

          {['login', 'register'].includes(mode) && <>
            <div className="auth__divider">or</div>
            <a className="btn btn--outline auth__google" href={`/auth/google/redirect${remember ? '?remember=1' : ''}`} onClick={continueWithGoogle}>
              <GoogleIcon /> Continue with Google
            </a>
          </>}

          <p className="auth__switch">
            {mode === 'register' ? 'Already have an account?' : mode === 'login' ? "Don't have an account?" : 'Remember your password?'}{' '}
            <button className="text-link" type="button" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </div>
      </section>
    </main>
  )
}

function Field({ label, name, error, trailing, ...props }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="auth__input">
        <input id={name} name={name} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} required {...props} />
        {trailing}
      </div>
      {error && <small id={`${name}-error`} className="field__error">{error}</small>}
    </div>
  )
}

function EyeIcon({ crossed }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="icon">
      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      {crossed && <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />}
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="google-icon">
      <path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.18-2.02H10v3.83h5.38a4.6 4.6 0 0 1-2 3.02v2.48h3.23c1.9-1.75 2.99-4.34 2.99-7.31Z" />
      <path fill="#34A853" d="M10 20c2.7 0 4.97-.9 6.62-2.46l-3.23-2.48c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.75-5.58-4.1H1.08v2.56A10 10 0 0 0 10 20Z" />
      <path fill="#FBBC05" d="M4.42 11.92a6.02 6.02 0 0 1 0-3.84V5.52H1.08a10 10 0 0 0 0 8.96l3.34-2.56Z" />
      <path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.82 1.5l2.86-2.86C14.96.99 12.7 0 10 0a10 10 0 0 0-8.92 5.52l3.34 2.56C5.2 5.73 7.4 3.98 10 3.98Z" />
    </svg>
  )
}
