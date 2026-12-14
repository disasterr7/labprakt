import { useEffect, useState } from 'react'
import { useGenres } from '../hooks/useGenres'
import {
  emptyMovieFilters,
  type MovieFilters,
} from '../services/movies'
import type { MovieStatus } from '../types/movie'

interface MovieFiltersFormProps {
  value: MovieFilters
  pending: boolean
  onApply: (filters: MovieFilters) => void
}

/**
 * Панель серверных фильтров каталога по названию, статусу и жанру.
 */
export function MovieFiltersForm({
  value,
  pending,
  onApply,
}: MovieFiltersFormProps) {
  const [draft, setDraft] = useState<MovieFilters>(value)
  const { load: genresLoad } = useGenres()
  const genres = genresLoad.status === 'success' ? genresLoad.data : []

  useEffect(() => {
    setDraft(value)
  }, [value])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    onApply({
      ...draft,
      query: draft.query.trim(),
    })
  }

  const reset = () => {
    setDraft(emptyMovieFilters)
    onApply(emptyMovieFilters)
  }

  return (
    <form className="filters-panel" onSubmit={submit}>
      <div className="filters-grid">
        <div className="form-group">
          <label htmlFor="filter-query">Поиск по названию</label>
          <input
            id="filter-query"
            type="text"
            maxLength={100}
            value={draft.query}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, query: e.target.value }))
            }
            placeholder="Введите часть названия…"
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="filter-status">Статус</label>
          <select
            id="filter-status"
            value={draft.status}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                status: e.target.value as 'all' | MovieStatus,
              }))
            }
            className="form-input"
          >
            <option value="all">Все статусы</option>
            <option value="planned">В планах</option>
            <option value="watching">Смотрю</option>
            <option value="watched">Просмотрено</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-genre">Жанр</label>
          <select
            id="filter-genre"
            value={draft.genreId}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, genreId: e.target.value }))
            }
            className="form-input"
          >
            <option value="all">Все жанры</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="filters-actions">
        <button type="submit" className="button-primary btn-sm" disabled={pending}>
          {pending ? 'Поиск…' : 'Применить'}
        </button>
        <button
          type="button"
          className="button-secondary btn-sm"
          onClick={reset}
          disabled={pending}
        >
          Сбросить
        </button>
      </div>
    </form>
  )
}
