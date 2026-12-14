import { Link } from 'react-router'
import { MovieCard } from '../components/MovieCard'
import { MovieFiltersForm } from '../components/MovieFiltersForm'
import type { MovieFilters } from '../services/movies'
import type { Movie } from '../types/movie'

interface MoviesPageProps {
  movies: Movie[]
  filters: MovieFilters
  loading: boolean
  loadError: string
  onApplyFilters: (filters: MovieFilters) => void
  onResetFilters: () => void
  onRetry: () => void
}

export function MoviesPage({
  movies,
  filters,
  loading,
  loadError,
  onApplyFilters,
  onResetFilters,
  onRetry,
}: MoviesPageProps) {
  const hasFilters =
    filters.query !== '' ||
    filters.status !== 'all' ||
    filters.genreId !== 'all'

  return (
    <section className="page-section">
      <div className="page-header-row">
        <div>
          <h1>Моя медиатека</h1>
          <p className="page-description">
            Список фильмов и сериалов, доступных для просмотра и оценивания.
          </p>
        </div>
        <Link to="/movies/new" className="button-primary">
          + Добавить фильм
        </Link>
      </div>

      <MovieFiltersForm
        value={filters}
        pending={loading}
        onApply={onApplyFilters}
      />

      {loading && movies.length === 0 ? (
        <div className="empty-placeholder" role="status">
          <p>Загружаем вашу медиатеку…</p>
        </div>
      ) : loadError ? (
        <div className="empty-placeholder" role="alert">
          <h3>Не удалось загрузить данные</h3>
          <p>{loadError}</p>
          <button
            type="button"
            className="button-primary"
            onClick={onRetry}
            style={{ marginTop: '1rem' }}
          >
            Повторить
          </button>
        </div>
      ) : !loading && movies.length === 0 ? (
        hasFilters ? (
          <div className="empty-placeholder">
            <h3>Ничего не найдено</h3>
            <p>По выбранным условиям фильтрации записей нет.</p>
            <button
              type="button"
              className="button-secondary"
              onClick={onResetFilters}
              style={{ marginTop: '1rem' }}
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="empty-placeholder">
            <h3>Каталог пуст</h3>
            <p>В вашей медиатеке пока нет ни одного фильма или сериала.</p>
            <Link
              to="/movies/new"
              className="button-primary"
              style={{ marginTop: '1rem' }}
            >
              + Добавить первый фильм
            </Link>
          </div>
        )
      ) : (
        <div className={`movie-list ${loading ? 'movie-list-pending' : ''}`}>
          {movies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              genreName={movie.genreName}
            />
          ))}
        </div>
      )}
    </section>
  )
}
