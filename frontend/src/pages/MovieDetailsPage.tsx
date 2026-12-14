import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getMovieById } from '../services/movies'
import {
  createReview,
  deleteReview,
  getReviewsByEntryId,
  type MediaReview,
} from '../services/reviews'
import type { Movie, MovieStatus } from '../types/movie'

interface MovieDetailsPageProps {
  movies: Movie[]
  onDelete: (id: string) => Promise<void>
}

const statusLabels: Record<MovieStatus, string> = {
  planned: 'В планах к просмотру',
  watching: 'Смотрю сейчас',
  watched: 'Просмотрено полностью',
}

export function MovieDetailsPage({ movies, onDelete }: MovieDetailsPageProps) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const movieFromList = movies.find((item) => item.id === id)
  const [fetchedMovie, setFetchedMovie] = useState<Movie | null>(null)
  const [movieLoading, setMovieLoading] = useState(false)
  const [movieError, setMovieError] = useState('')

  const movie = movieFromList ?? (fetchedMovie?.id === id ? fetchedMovie : undefined)

  const [reviews, setReviews] = useState<MediaReview[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewsError, setReviewsError] = useState('')
  const [reviewBody, setReviewBody] = useState('')
  const [reviewPending, setReviewPending] = useState(false)
  const [reviewSubmitError, setReviewSubmitError] = useState('')
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null)

  useEffect(() => {
    if (!id || movieFromList) {
      setMovieLoading(false)
      setMovieError('')
      return
    }

    let active = true
    setMovieLoading(true)
    setMovieError('')

    getMovieById(id)
      .then((item) => {
        if (active) setFetchedMovie(item)
      })
      .catch((err: unknown) => {
        if (!active) return
        setMovieError(
          err instanceof Error ? err.message : 'Не удалось загрузить запись.',
        )
      })
      .finally(() => {
        if (active) setMovieLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, movieFromList])

  useEffect(() => {
    if (!movie?.id) {
      setReviews([])
      return
    }

    let active = true
    setReviewsLoading(true)
    setReviewsError('')

    getReviewsByEntryId(movie.id)
      .then((items) => {
        if (active) setReviews(items)
      })
      .catch((err: unknown) => {
        if (!active) return
        setReviewsError(
          err instanceof Error ? err.message : 'Не удалось загрузить заметки.',
        )
      })
      .finally(() => {
        if (active) setReviewsLoading(false)
      })

    return () => {
      active = false
    }
  }, [movie?.id])

  if (movieLoading && !movie) {
    return (
      <section className="page-section">
        <p role="status" className="field-hint field-hint-loading">
          Загружаем карточку…
        </p>
      </section>
    )
  }

  if (movieError && !movie) {
    return (
      <section className="page-section not-found-box" role="alert">
        <h1>Не удалось загрузить запись</h1>
        <p className="page-description">{movieError}</p>
        <Link to="/movies" className="button-secondary">
          ← Вернуться к списку
        </Link>
      </section>
    )
  }

  if (!movie) {
    return (
      <section className="page-section not-found-box">
        <h1>Фильм или сериал не найден</h1>
        <p className="page-description">
          Записи с идентификатором «{id}» нет в базе данных приложения.
        </p>
        <Link to="/movies" className="button-secondary">
          ← Вернуться к списку
        </Link>
      </section>
    )
  }

  const genreName = movie.genreName || movie.genre

  const handleDelete = async () => {
    if (deleting) return
    const confirmed = window.confirm(
      `Вы действительно хотите удалить запись «${movie.title}» из медиатеки?`,
    )
    if (!confirmed) return

    try {
      setDeleting(true)
      setDeleteError('')
      await onDelete(movie.id)
      navigate('/movies')
    } catch (err: unknown) {
      setDeleteError(
        err instanceof Error ? err.message : 'Не удалось удалить запись.',
      )
    } finally {
      setDeleting(false)
    }
  }

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (reviewPending) return

    const trimmed = reviewBody.trim()
    if (trimmed.length === 0 || trimmed.length > 500) {
      setReviewSubmitError('Заметка должна содержать от 1 до 500 символов.')
      return
    }

    try {
      setReviewPending(true)
      setReviewSubmitError('')
      const created = await createReview(movie.id, trimmed)
      setReviews((prev) => [created, ...prev])
      setReviewBody('')
    } catch (err: unknown) {
      setReviewSubmitError(
        err instanceof Error ? err.message : 'Не удалось сохранить заметку.',
      )
    } finally {
      setReviewPending(false)
    }
  }

  const handleDeleteReview = async (reviewId: string) => {
    if (deletingReviewId) return
    try {
      setDeletingReviewId(reviewId)
      setReviewsError('')
      await deleteReview(reviewId)
      setReviews((prev) => prev.filter((item) => item.id !== reviewId))
    } catch (err: unknown) {
      setReviewsError(
        err instanceof Error ? err.message : 'Не удалось удалить заметку.',
      )
    } finally {
      setDeletingReviewId(null)
    }
  }

  return (
    <article className="page-section movie-details">
      <div className="movie-details-top">
        <Link to="/movies" className="back-link">
          ← К списку фильмов
        </Link>
        <div className="movie-details-actions">
          <Link to={`/movies/${movie.id}/edit`} className="button-secondary btn-sm">
            ✎ Редактировать
          </Link>
          <button
            type="button"
            className="button-danger btn-sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Удаление…' : '🗑 Удалить'}
          </button>
        </div>
      </div>

      {deleteError && (
        <div role="alert" className="form-error-banner" style={{ marginBottom: '16px' }}>
          ⚠️ {deleteError}
        </div>
      )}

      <header className="movie-details-header">
        <div className="header-status-row">
          <span className={`status-badge status-${movie.status}`}>
            {statusLabels[movie.status]}
          </span>
          <span className="priority-badge">
            Приоритет: {movie.priority === 'high' ? 'Высокий' : movie.priority === 'medium' ? 'Средний' : 'Низкий'}
          </span>
        </div>
        <h1>{movie.title}</h1>
        {movie.originalTitle && (
          <p className="movie-original-title-large">
            {movie.originalTitle} ({movie.releaseYear})
          </p>
        )}
      </header>

      <div className="movie-meta-grid">
        <div className="meta-item">
          <span className="meta-label">Формат:</span>
          <span className="meta-value">{movie.type === 'movie' ? 'Фильм' : 'Сериал'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Год выпуска:</span>
          <span className="meta-value">{movie.releaseYear}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Жанр:</span>
          <span className="meta-value">{genreName || 'Не указан'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Режиссёр / Создатель:</span>
          <span className="meta-value">{movie.directorOrCreator || 'Не указан'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Длительность:</span>
          <span className="meta-value">{movie.durationOrEpisodes || 'Не указана'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Рейтинг:</span>
          <span className="meta-value rating-highlight">★ {movie.rating.toFixed(1)} / 10</span>
        </div>
      </div>

      <div className="movie-synopsis">
        <h2>Описание сюжета</h2>
        <p>{movie.description || 'Описание пока не добавлено.'}</p>
      </div>

      <section className="reviews-section">
        <h2>Личные заметки и отзывы</h2>

        <form className="review-form" onSubmit={handleAddReview} noValidate>
          {reviewSubmitError && (
            <div role="alert" className="form-error-banner">
              ⚠️ {reviewSubmitError}
            </div>
          )}
          <div className="form-group">
            <label htmlFor="review-body">Новая заметка</label>
            <textarea
              id="review-body"
              rows={2}
              maxLength={500}
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Напишите впечатление или заметку к просмотру…"
              className="form-input form-textarea"
              disabled={reviewPending}
            />
          </div>
          <button
            type="submit"
            className="button-primary btn-sm"
            disabled={reviewPending}
          >
            {reviewPending ? 'Сохраняем…' : 'Добавить заметку'}
          </button>
        </form>

        {reviewsError && (
          <div role="alert" className="form-error-banner" style={{ marginTop: '12px' }}>
            ⚠️ {reviewsError}
          </div>
        )}

        {reviewsLoading ? (
          <p role="status" className="field-hint field-hint-loading" style={{ marginTop: '12px' }}>
            Загружаем заметки…
          </p>
        ) : reviews.length === 0 ? (
          <p className="reviews-empty">Заметок пока нет.</p>
        ) : (
          <ul className="reviews-list">
            {reviews.map((review) => (
              <li key={review.id} className="review-item">
                <p className="review-body">{review.body}</p>
                <div className="review-footer">
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleString('ru-RU')}
                  </span>
                  <button
                    type="button"
                    className="button-retry"
                    onClick={() => handleDeleteReview(review.id)}
                    disabled={deletingReviewId === review.id}
                  >
                    {deletingReviewId === review.id ? 'Удаление…' : 'Удалить'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="movie-details-footer">
        <Link to="/movies" className="button-secondary">
          ← Вернуться в каталог
        </Link>
      </footer>
    </article>
  )
}
