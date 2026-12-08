import { Navigate, Outlet, useLocation } from 'react-router'
import type { AuthState } from '../hooks/useAuth'

/**
 * Защищает вложенные маршруты от неавторизованного доступа.
 */
export function RequireAuth({ auth }: { auth: AuthState }) {
  const location = useLocation()

  if (auth.status === 'checking') {
    return (
      <section className="page-section">
        <p role="status" className="field-hint field-hint-loading">
          Проверяем сессию…
        </p>
      </section>
    )
  }

  if (auth.status === 'guest') {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  return <Outlet />
}
