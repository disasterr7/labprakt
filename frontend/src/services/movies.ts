import { supabase } from '../lib/supabase'
import type {
  Movie,
  MovieDraft,
  MoviePriority,
  MovieStatus,
  MovieType,
} from '../types/movie'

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
}

const movieColumns =
  'id, owner_id, genre_id, title, original_title, description, type, release_year, rating, status, priority, duration_or_episodes, director_or_creator, created_at'

function fromRow(row: MovieRow): Movie {
  return {
    id: row.id,
    title: row.title,
    originalTitle: row.original_title,
    description: row.description,
    type: row.type,
    genre: row.genre_id,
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
 * Загружает личный список фильмов и сериалов текущего пользователя.
 */
export async function getMovies(): Promise<Movie[]> {
  const { data, error } = await supabase
    .from('media_entries')
    .select(movieColumns)
    .order('created_at', { ascending: false })
    .overrideTypes<MovieRow[], { merge: false }>()

  if (error) {
    throw new Error(`Не удалось загрузить фильмы: ${error.message}`)
  }

  return data.map(fromRow)
}

/**
 * Создаёт новую запись в таблице media_entries и возвращает её с преобразованием.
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
 * Обновляет существующую запись пользователя по её id.
 */
export async function updateMovie(id: string, draft: MovieDraft): Promise<void> {
  const { error } = await supabase
    .from('media_entries')
    .update(toWrite(draft))
    .eq('id', id)

  if (error) {
    throw new Error(`Не удалось обновить запись: ${error.message}`)
  }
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
