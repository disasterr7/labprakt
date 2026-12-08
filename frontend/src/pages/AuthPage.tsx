import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import type { AuthState } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

type AuthMode = 'signin' | 'signup'

interface AuthPageProps {
  auth: AuthState
}

/**
 * Страница входа и регистрации пользователя через Supabase Auth.
 */
export function AuthPage({ auth }: AuthPageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string } | null
  const redirectTo =
    state?.from && state.from !== '/auth' ? state.from : '/movies'

  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  if (auth.status === 'authenticated') {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Введите адрес электронной почты.')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов.')
      return
    }

    try {
      setPending(true)

      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (signUpError) throw signUpError

        if (data.session) {
          navigate(redirectTo, { replace: true })
        } else {
          setMessage('Проверьте почту и подтвердите регистрацию.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })
        if (signInError) throw signInError

        navigate(redirectTo, { replace: true })
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось выполнить авторизацию.',
      )
    } finally {
      setPending(false)
    }
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setError('')
    setMessage('')
  }

  return (
    <section className="page-section">
      <div className="form-container auth-container">
        <header className="form-header">
          <h1>{mode === 'signin' ? 'Вход в медиатеку' : 'Регистрация'}</h1>
          <p className="page-description">
            {mode === 'signin'
              ? 'Войдите в свой аккаунт, чтобы работать со списком фильмов и сериалов.'
              : 'Создайте учётную запись для хранения личной медиатеки в Supabase.'}
          </p>
        </header>

        <div className="auth-tabs" role="tablist" aria-label="Режим авторизации">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`auth-tab ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => switchMode('signin')}
            disabled={pending}
          >
            Вход
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
            disabled={pending}
          >
            Регистрация
          </button>
        </div>

        <form className="movie-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div role="alert" className="form-error-banner">
              {error}
            </div>
          )}

          {message && (
            <div role="status" className="auth-info-banner">
              {message}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">
              Email <span className="required-star">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="form-input"
              disabled={pending}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">
              Пароль <span className="required-star">*</span>
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={
                mode === 'signin' ? 'current-password' : 'new-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              className="form-input"
              disabled={pending}
              required
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="button-primary"
              disabled={pending}
            >
              {pending
                ? 'Выполняется…'
                : mode === 'signin'
                  ? 'Войти'
                  : 'Зарегистрироваться'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
