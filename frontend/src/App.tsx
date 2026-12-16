import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { RequireAuth } from './components/RequireAuth'
import { useAuth } from './hooks/useAuth'
import { AuthPage } from './pages/AuthPage'
import { EditMoviePage } from './pages/EditMoviePage'
import { MovieDetailsPage } from './pages/MovieDetailsPage'
import { MoviesPage } from './pages/MoviesPage'
import { NewMoviePage } from './pages/NewMoviePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SummaryPage } from './pages/SummaryPage'
import {
  createMovie,
  deleteMovie,
  emptyMovieFilters,
  getMovies,
  updateMovie,
  type MovieFilters,
} from './services/movies'
import type { Movie, MovieDraft } from './types/movie'
import './App.css'

export default function App() {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.session.user.id : null

  const [movies, setMovies] = useState<Movie[]>([])
  const [appliedFilters, setAppliedFilters] =
    useState<MovieFilters>(emptyMovieFilters)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const refreshMovies = useCallback(async (filters: MovieFilters) => {
    const items = await getMovies(filters)
    setMovies(items)
  }, [])

  useEffect(() => {
    if (!userId) {
      setMovies([])
      setAppliedFilters(emptyMovieFilters)
      setLoading(false)
      setLoadError('')
      return
    }

    let active = true
    setLoading(true)
    setLoadError('')

    getMovies(appliedFilters)
      .then((items) => {
        if (!active) return
        setMovies(items)
      })
      .catch((err: unknown) => {
        if (!active) return
        setLoadError(
          err instanceof Error ? err.message : 'Не удалось загрузить фильмы.',
        )
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [userId, appliedFilters, reloadToken])

  useEffect(() => {
    setMovies([])
  }, [userId])

  const handleApplyFilters = (nextFilters: MovieFilters) => {
    setAppliedFilters(nextFilters)
  }

  const handleResetFilters = () => {
    setAppliedFilters(emptyMovieFilters)
  }

  const handleRetryLoad = () => {
    setReloadToken((prev) => prev + 1)
  }

  const handleCreateMovie = async (draft: MovieDraft): Promise<string> => {
    const created = await createMovie(draft)
    await refreshMovies(appliedFilters)
    return created.id
  }

  const handleUpdateMovie = async (id: string, draft: MovieDraft) => {
    await updateMovie(id, draft)
    await refreshMovies(appliedFilters)
  }

  const handleDeleteMovie = async (id: string) => {
    await deleteMovie(id)
    await refreshMovies(appliedFilters)
  }

  return (
    <Routes>
      <Route element={<AppLayout auth={auth} />}>
        <Route index element={<Navigate to="/movies" replace />} />
        <Route path="auth" element={<AuthPage auth={auth} />} />

        <Route element={<RequireAuth auth={auth} />}>
          <Route
            path="movies"
            element={
              <MoviesPage
                movies={movies}
                filters={appliedFilters}
                loading={loading}
                loadError={loadError}
                onApplyFilters={handleApplyFilters}
                onResetFilters={handleResetFilters}
                onRetry={handleRetryLoad}
              />
            }
          />
          <Route
            path="movies/new"
            element={<NewMoviePage onCreate={handleCreateMovie} />}
          />
          <Route
            path="movies/:id"
            element={
              <MovieDetailsPage movies={movies} onDelete={handleDeleteMovie} />
            }
          />
          <Route
            path="movies/:id/edit"
            element={
              <EditMoviePage movies={movies} onUpdate={handleUpdateMovie} />
            }
          />
          <Route
            path="summary"
            element={<SummaryPage movies={movies} />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
