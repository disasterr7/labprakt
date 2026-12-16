export type MovieStatus = 'planned' | 'watching' | 'watched'

export type SummaryMovie = {
  status: MovieStatus
  rating: number
}

export type MovieSummary = {
  total: number
  watched: number
  averageRating: number
}

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'planned',
  'watching',
  'watched',
])

function isSummaryMovie(value: unknown): value is SummaryMovie {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const candidate = value as { status?: unknown; rating?: unknown }

  if (typeof candidate.status !== 'string' || !VALID_STATUSES.has(candidate.status)) {
    return false
  }

  if (
    typeof candidate.rating !== 'number' ||
    !Number.isFinite(candidate.rating) ||
    candidate.rating < 1 ||
    candidate.rating > 10
  ) {
    return false
  }

  return true
}

/**
 * Проверяет тело запроса для маршрута сводки во время выполнения.
 */
export function parseSummaryBody(value: unknown): SummaryMovie[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект')
  }

  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length > 500) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'items должен быть массивом до 500 элементов',
    )
  }

  if (!items.every(isSummaryMovie)) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Проверьте поля элементов: status (planned/watching/watched) и rating (от 1 до 10)',
    )
  }

  return items
}

/**
 * Чистая функция расчёта сводки по переданному списку фильмов.
 */
export function calculateMovieSummary(items: SummaryMovie[]): MovieSummary {
  const total = items.length
  const watched = items.filter((item) => item.status === 'watched').length
  const averageRating =
    total === 0
      ? 0
      : Math.round(
          (items.reduce((sum, item) => sum + item.rating, 0) / total) * 10,
        ) / 10

  return {
    total,
    watched,
    averageRating,
  }
}
