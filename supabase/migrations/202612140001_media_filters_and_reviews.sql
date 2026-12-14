-- Миграция индексов, уточнения внешнего ключа и дочерней таблицы личных заметок
-- Лабораторная работа №7: Фильтры БД, связи и дочерний сценарий

-- 1. Явная фиксация внешнего ключа genre_id (ON UPDATE CASCADE / ON DELETE RESTRICT)
alter table public.media_entries
  drop constraint if exists media_entries_genre_id_fkey;

alter table public.media_entries
  add constraint media_entries_genre_id_fkey
  foreign key (genre_id) references public.genres(id)
  on update cascade on delete restrict;

-- 2. Индексы под частые фильтры по владельцу, статусу и жанру
create index if not exists media_entries_owner_status_idx
  on public.media_entries(owner_id, status);

create index if not exists media_entries_genre_id_idx
  on public.media_entries(genre_id);

-- 3. Личная дочерняя таблица заметок/отзывов к записи медиатеки
create table if not exists public.media_reviews (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.media_entries(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),

  constraint media_reviews_body_length
    check (char_length(btrim(body)) between 1 and 500)
);

create index if not exists media_reviews_entry_id_idx
  on public.media_reviews(entry_id);

alter table public.media_reviews enable row level security;

revoke all on table public.media_reviews from anon, authenticated;

grant select, insert, delete
  on table public.media_reviews
  to authenticated;

create policy "media_reviews select own"
  on public.media_reviews
  for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );

create policy "media_reviews insert own parent"
  on public.media_reviews
  for insert
  to authenticated
  with check (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
    and exists (
      select 1
      from public.media_entries parent
      where parent.id = entry_id
        and parent.owner_id = (select auth.uid())
    )
  );

create policy "media_reviews delete own"
  on public.media_reviews
  for delete
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );
