import type { Movie } from '../types/movie'

export type MovieSummary = {
  total: number
  watched: number
  averageRating: number
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

export async function getMovieSummary(items: Movie[]): Promise<MovieSummary> {
  if (!apiBaseUrl) {
    throw new Error('Не задана переменная окружения VITE_API_BASE_URL')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/summary/movies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ status, rating }) => ({ status, rating })),
      }),
    })
  } catch {
    throw new Error(
      'Сервер сводки (Node API) недоступен. Запустите backend, при этом CRUD-операции через Supabase продолжают работать.',
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Ошибка API: ${response.status}`)
  }

  return payload.data as MovieSummary
}
