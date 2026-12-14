import { supabase } from '../lib/supabase'

export type MediaReview = {
  id: string
  entryId: string
  body: string
  createdAt: string
}

type MediaReviewRow = {
  id: string
  entry_id: string
  owner_id: string
  body: string
  created_at: string
}

const reviewColumns = 'id, entry_id, owner_id, body, created_at'

function fromReviewRow(row: MediaReviewRow): MediaReview {
  return {
    id: row.id,
    entryId: row.entry_id,
    body: row.body,
    createdAt: row.created_at,
  }
}

/**
 * Загружает личные заметки к конкретному фильму или сериалу.
 */
export async function getReviewsByEntryId(
  entryId: string,
): Promise<MediaReview[]> {
  const { data, error } = await supabase
    .from('media_reviews')
    .select(reviewColumns)
    .eq('entry_id', entryId)
    .order('created_at', { ascending: false })
    .overrideTypes<MediaReviewRow[], { merge: false }>()

  if (error) {
    throw new Error(`Не удалось загрузить заметки: ${error.message}`)
  }

  return data.map(fromReviewRow)
}

/**
 * Добавляет личную заметку к записи медиатеки.
 */
export async function createReview(
  entryId: string,
  body: string,
): Promise<MediaReview> {
  const { data, error } = await supabase
    .from('media_reviews')
    .insert({
      entry_id: entryId,
      body: body.trim(),
    })
    .select(reviewColumns)
    .single()
    .overrideTypes<MediaReviewRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось добавить заметку: ${error.message}`)
  }

  return fromReviewRow(data)
}

/**
 * Удаляет личную заметку по её id.
 */
export async function deleteReview(id: string): Promise<void> {
  const { error } = await supabase
    .from('media_reviews')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Не удалось удалить заметку: ${error.message}`)
  }
}
