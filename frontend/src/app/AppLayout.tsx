import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import type { AuthState } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

interface AppLayoutProps {
  auth: AuthState
}

export function AppLayout({ auth }: AppLayoutProps) {
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const handleSignOut = async () => {
    try {
      setSigningOut(true)
      setSignOutError('')
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch (err: unknown) {
      setSignOutError(
        err instanceof Error ? err.message : 'Не удалось выйти из аккаунта.',
      )
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <p className="app-title">Каталог фильмов и сериалов</p>
        <div className="app-header-right">
          {auth.status === 'authenticated' && (
            <nav aria-label="Основная навигация" className="app-nav">
              <NavLink
                to="/movies"
                end
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Каталог
              </NavLink>
              <NavLink
                to="/movies/new"
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Добавить
              </NavLink>
              <NavLink
                to="/summary"
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Сводка
              </NavLink>
            </nav>
          )}

          {auth.status === 'authenticated' && (
            <div className="user-session-bar">
              <span className="user-email" title={auth.session.user.email ?? ''}>
                {auth.session.user.email}
              </span>
              <button
                type="button"
                className="button-signout"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? 'Выход…' : 'Выйти'}
              </button>
            </div>
          )}
        </div>
      </header>

      {signOutError && (
        <div role="alert" className="form-error-banner" style={{ marginBottom: '16px' }}>
          {signOutError}
        </div>
      )}

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
