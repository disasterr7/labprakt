-- Миграция политик владельца для таблицы личных записей медиатеки
-- Лабораторная работа №6: Авторизация и изоляция данных пользователей

alter table public.media_entries
  alter column owner_id set default auth.uid();

revoke all on table public.media_entries from anon, authenticated;

grant select, insert, update, delete
  on table public.media_entries
  to authenticated;

create policy "media_entries select own"
  on public.media_entries
  for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );

create policy "media_entries insert own"
  on public.media_entries
  for insert
  to authenticated
  with check (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );

create policy "media_entries update own"
  on public.media_entries
  for update
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  )
  with check (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );

create policy "media_entries delete own"
  on public.media_entries
  for delete
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = owner_id
  );
