import { supabase } from '../lib/supabase'
import type {
  Movie,
  MovieDraft,
  MoviePriority,
  MovieStatus,
  MovieType,
} from '../types/movie'

export type MovieFilters = {
  query: string
  status: 'all' | Movie['status']
  genreId: 'all' | string
}

export const emptyMovieFilters: MovieFilters = {
  query: '',
  status: 'all',
  genreId: 'all',
}

type MovieRow = {
  id: string
  owner_id: string
  genre_id: string
  title: string
  original_title: string
  description: string
  type: MovieType
  release_year: number
  rating: number
  status: MovieStatus
  priority: MoviePriority
  duration_or_episodes: string
  director_or_creator: string
  created_at: string
  genres: { id: string; name: string } | null
}

const movieColumns = `
  id, owner_id, genre_id, title, original_title, description,
  type, release_year, rating, status, priority,
  duration_or_episodes, director_or_creator, created_at,
  genres(id, name)
`

function fromRow(row: MovieRow): Movie {
  if (!row.genres) {
    throw new Error('Не найдено связанное название жанра для записи.')
  }

  return {
    id: row.id,
    title: row.title,
    originalTitle: row.original_title,
    description: row.description,
    type: row.type,
    genre: row.genre_id,
    genreName: row.genres.name,
    releaseYear: row.release_year,
    rating: Number(row.rating),
    status: row.status,
    priority: row.priority,
    durationOrEpisodes: row.duration_or_episodes,
    directorOrCreator: row.director_or_creator,
  }
}

function toWrite(draft: MovieDraft) {
  return {
    genre_id: draft.genre,
    title: draft.title.trim(),
    original_title: draft.originalTitle.trim(),
    description: draft.description.trim(),
    type: draft.type,
    release_year: draft.releaseYear,
    rating: draft.rating,
    status: draft.status,
    priority: draft.priority,
    duration_or_episodes: draft.durationOrEpisodes.trim(),
    director_or_creator: draft.directorOrCreator.trim(),
  }
}

/**
 * Загружает личный список фильмов с серверной фильтрацией и вложенным жанром.
 */
export async function getMovies(
  filters: MovieFilters = emptyMovieFilters,
): Promise<Movie[]> {
  let request = supabase
    .from('media_entries')
    .select(movieColumns)
    .order('created_at', { ascending: false })

  const query = filters.query.trim()
  if (query) {
    request = request.ilike('title', `%${query}%`)
  }
  if (filters.status !== 'all') {
    request = request.eq('status', filters.status)
  }
  if (filters.genreId !== 'all') {
    request = request.eq('genre_id', filters.genreId)
  }

  const { data, error } = await request.overrideTypes<
    MovieRow[],
    { merge: false }
  >()

  if (error) {
    throw new Error(`Не удалось загрузить фильмы: ${error.message}`)
  }

  return data.map(fromRow)
}

/**
 * Загружает одну запись по id вместе со связанным названием жанра.
 */
export async function getMovieById(id: string): Promise<Movie | null> {
  const { data, error } = await supabase
    .from('media_entries')
    .select(movieColumns)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<MovieRow | null, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось загрузить запись: ${error.message}`)
  }

  return data ? fromRow(data) : null
}

/**
 * Создаёт новую запись в таблице media_entries и возвращает её со связанным жанром.
 */
export async function createMovie(draft: MovieDraft): Promise<Movie> {
  const { data, error } = await supabase
    .from('media_entries')
    .insert(toWrite(draft))
    .select(movieColumns)
    .single()
    .overrideTypes<MovieRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось создать запись: ${error.message}`)
  }

  return fromRow(data)
}

/**
 * Обновляет существующую запись пользователя по её id и возвращает актуальные данные из БД.
 */
export async function updateMovie(id: string, draft: MovieDraft): Promise<Movie> {
  const { data, error } = await supabase
    .from('media_entries')
    .update(toWrite(draft))
    .eq('id', id)
    .select(movieColumns)
    .single()
    .overrideTypes<MovieRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось обновить запись: ${error.message}`)
  }

  return fromRow(data)
}

/**
 * Удаляет запись пользователя по её id.
 */
export async function deleteMovie(id: string): Promise<void> {
  const { error } = await supabase
    .from('media_entries')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Не удалось удалить запись: ${error.message}`)
  }
}
