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
import {
  createMovie,
  deleteMovie,
  getMovies,
  updateMovie,
} from './services/movies'
import type { Movie, MovieDraft } from './types/movie'
import './App.css'

export default function App() {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.session.user.id : null

  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const refreshMovies = useCallback(async () => {
    const items = await getMovies()
    setMovies(items)
  }, [])

  useEffect(() => {
    if (!userId) {
      setMovies([])
      setLoading(false)
      setLoadError('')
      return
    }

    let active = true
    setMovies([])
    setLoading(true)
    setLoadError('')

    getMovies()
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
  }, [userId, reloadToken])

  const handleRetryLoad = () => {
    setReloadToken((prev) => prev + 1)
  }

  const handleCreateMovie = async (draft: MovieDraft): Promise<string> => {
    const created = await createMovie(draft)
    await refreshMovies()
    return created.id
  }

  const handleUpdateMovie = async (id: string, draft: MovieDraft) => {
    await updateMovie(id, draft)
    await refreshMovies()
  }

  const handleDeleteMovie = async (id: string) => {
    await deleteMovie(id)
    await refreshMovies()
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
                loading={loading}
                loadError={loadError}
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
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
