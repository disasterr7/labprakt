import { useState } from 'react'
import { Link } from 'react-router'
import { getMovieSummary, type MovieSummary } from '../services/summary'
import type { Movie } from '../types/movie'

interface SummaryPageProps {
  movies: Movie[]
}

type SummaryState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'success'; data: MovieSummary }
  | { status: 'error'; message: string }

function buildSnapshotKey(movies: Movie[]): string {
  return movies.map((m) => `${m.id}:${m.status}:${m.rating}`).join('|')
}

export function SummaryPage({ movies }: SummaryPageProps) {
  const [state, setState] = useState<SummaryState>({ status: 'idle' })
  const [calculatedKey, setCalculatedKey] = useState<string>('')

  const currentKey = buildSnapshotKey(movies)
  const isStale = state.status === 'success' && calculatedKey !== currentKey

  const handleCalculate = async () => {
    setState({ status: 'pending' })
    const snapshot = currentKey
    try {
      const data = await getMovieSummary(movies)
      setCalculatedKey(snapshot)
      setState({ status: 'success', data })
    } catch (err: unknown) {
      setState({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Не удалось рассчитать сводку через API.',
      })
    }
  }

  return (
    <section className="page-section">
      <div className="page-header-row">
        <div>
          <h1>Сводка каталога</h1>
          <p className="page-description">
            Расчёт показателей выполняется на отдельном Node.js API по уже
            загруженному списку фильмов ({movies.length} шт.).
          </p>
        </div>
        <div className="summary-actions">
          <button
            type="button"
            className="button-primary"
            onClick={handleCalculate}
            disabled={state.status === 'pending'}
          >
            {state.status === 'pending' ? 'Расчёт…' : 'Рассчитать'}
          </button>
          <Link to="/movies" className="button-secondary">
            К каталогу
          </Link>
        </div>
      </div>

      {state.status === 'idle' && (
        <div className="empty-placeholder">
          <h3>Сводка ещё не рассчитывалась</h3>
          <p>
            Нажмите кнопку «Рассчитать», чтобы отправить текущий список записей
            (только поля <code>status</code> и <code>rating</code>) на backend
            API.
          </p>
        </div>
      )}

      {state.status === 'pending' && (
        <div className="empty-placeholder" role="status">
          <h3>Выполняется расчёт…</h3>
          <p>Ожидаем ответ от Node.js API.</p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="empty-placeholder" role="alert">
          <h3>Ошибка расчёта сводки</h3>
          <p>{state.message}</p>
          <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#6b7280' }}>
            Вы по-прежнему можете добавлять, редактировать и удалять фильмы в{' '}
            <Link to="/movies">каталоге</Link> — CRUD через Supabase не зависит
            от сервиса сводки.
          </p>
        </div>
      )}

      {state.status === 'success' && (
        <div>
          {isStale && (
            <div role="status" className="form-error-banner" style={{ marginBottom: '16px' }}>
              Исходный список фильмов изменился после последнего расчёта —
              показатели могли устареть. Нажмите «Рассчитать», чтобы обновить.
            </div>
          )}

          <div className="summary-grid">
            <div className="summary-card">
              <span className="summary-card-label">Всего записей</span>
              <strong className="summary-card-value">{state.data.total}</strong>
            </div>
            <div className="summary-card">
              <span className="summary-card-label">Просмотрено</span>
              <strong className="summary-card-value">{state.data.watched}</strong>
            </div>
            <div className="summary-card">
              <span className="summary-card-label">Средняя оценка</span>
              <strong className="summary-card-value">
                {state.data.total === 0 ? '—' : state.data.averageRating}
              </strong>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
