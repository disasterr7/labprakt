# Каталог фильмов и сериалов (Movie & TV Show Catalog)

Учебный проект в рамках курса **«Практический курс веб-разработки: React, TypeScript, Node и Supabase»**.

- **Студент**: Ребдев Дмитрий Юрьевич
- **Группа**: ПИ2
- **Преподаватель**: ст. преп. кафедры ИТ Бричаг Д.В.
- **Учебный год**: 2026 г.

---

## 1. Тема и основной пользовательский сценарий

- **Тема проекта**: Каталог фильмов и сериалов — просмотр, оценки и избранное.
- **Целевой пользователь**: Любитель кинематографа, желающий упорядочить свои просмотры и находить новое кино.
- **Основной сценарий**: Приложение помогает пользователю вести персональную медиатеку. Пользователь может просматривать каталог кинокартин и сериалов, фильтровать их по статусу («В планах», «Смотрю», «Просмотрено»), открывать подробную карточку конкретного фильма, создавать новые записи через форму с выбором жанра из облачной базы данных Supabase (PostgreSQL), редактировать существующие данные и удалять фильмы с подтверждением.

---

## 2. Стек технологий

- **Фреймворк UI**: React 19
- **Язык**: TypeScript 6 (frontend), TypeScript 7 (backend)
- **Клиентская маршрутизация**: React Router 8 (`react-router`)
- **Backend API**: Node.js 24, Express 5, `cors` (отдельный пакет `backend`)
- **База данных и Auth**: Supabase (PostgreSQL, Row Level Security)
- **Клиентская библиотека БД**: `@supabase/supabase-js`
- **Сборщик / Dev-сервер**: Vite 8
- **Среда выполнения (Runtime)**: Node.js `24.21.0` (npm 12)
- **Контроль версий**: Git

---

## 3. Требования к среде выполнения и переменные окружения

- **Версия Node.js**: `24.21.0` (зафиксирована в файле `.node-version`).
- **Менеджер пакетов**: `npm` (версия 10+ / 12+).
- **Переменные окружения frontend** (создайте `frontend/.env.local` по образцу `frontend/.env.example`):
  ```env
  VITE_SUPABASE_URL=https://your-project.supabase.co
  VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
  VITE_API_BASE_URL=http://localhost:3000
  ```
- **Переменные окружения backend** (при необходимости скопируйте `backend/.env.example` в `backend/.env`):
  ```env
  PORT=3000
  FRONTEND_ORIGIN=http://localhost:5173
  ```
  > ⚠️ **Безопасность**: Файлы `.env` и `.env.local` исключены из Git правилами `.gitignore`. Секретный ключ (`secret_key` / `service_role`) и пароль базы данных **никогда** не помещаются во frontend или публичные репозитории.

---

## 4. Схема данных в PostgreSQL (Supabase)

Схема создается через миграцию `supabase/migrations/202610220001_initial_schema.sql` и наполняется через `supabase/seed.sql`:

1. **Таблица `public.genres` (публичный справочник):**
   - `id text primary key` — строковый идентификатор без пробелов (`sci-fi`, `drama`, `crime` и др.);
   - `name text not null unique` — название жанра на русском языке;
   - **Доступ**: RLS включен, ролям `anon` и `authenticated` выдан `GRANT SELECT` с политикой `using (true)`. Запись запрещена.

2. **Таблица `public.media_entries` (основная сущность):**
   - `id uuid primary key default gen_random_uuid()`;
   - `owner_id uuid not null references auth.users(id) on delete cascade`;
   - `genre_id text not null references public.genres(id) on update cascade on delete restrict`;
   - `title text not null` (CHECK: длина от 2 до 100 знаков);
   - `original_title text not null default ''`;
   - `description text not null default ''`;
   - `type text not null` (CHECK: `'movie'` или `'series'`);
   - `release_year integer not null` (CHECK: 1895–2100);
   - `rating numeric(3, 1) not null` (CHECK: 1.0–10.0);
   - `status text not null` (CHECK: `'planned'`, `'watching'`, `'watched'`);
   - `priority text not null` (CHECK: `'low'`, `'medium'`, `'high'`);
   - `duration_or_episodes text not null default ''`;
   - `director_or_creator text not null default ''`;
   - `created_at timestamptz not null default now()`;
   - **Доступ**: RLS включен, клиентские права и политики отсутствуют (таблица закрыта от клиента до подключения авторизации в ЛР 6).

---

## 5. Маршруты приложения

В проекте настроена клиентская навигация SPA (Single Page Application) без перезагрузки страниц:

| Маршрут | Описание | Компонент |
| :--- | :--- | :--- |
| `/` | Перенаправление на каталог | `<Navigate to="/movies" replace />` |
| `/movies` | Список фильмов с фильтрацией по статусу просмотра | `<MoviesPage />` |
| `/movies/:id` | Подробная карточка фильма по ID с кнопками редактирования и удаления | `<MovieDetailsPage />` |
| `/movies/new` | Экран создания новой картины с сетевой формой | `<NewMoviePage />` |
| `/movies/:id/edit` | Экран редактирования картины с предзаполненной сетевой формой | `<EditMoviePage />` |
| `/summary` | Экран сводки каталога через собственный Node API (`POST /api/summary/movies`) | `<SummaryPage />` |
| `/movies/missing` | Обработка отсутствующей записи по ID | `<MovieDetailsPage />` (сообщение «Фильм не найден») |
| `*` (любой другой) | Страница ошибки 404 (неизвестный адрес) | `<NotFoundPage />` |

*Все страницы отображаются внутри общего макета `<AppLayout />` со сквозной шапкой и навигацией.*

---

## 6. Инструкция по установке и запуску (два процесса)

Для работы приложения с экраном сводки запускаются два отдельных процесса в разных терминалах: **backend** (порт `3000`) и **frontend** (порт `5173`).

### 6.1. Запуск backend (Express API, порт 3000)

```bash
cd backend
npm ci
npm run dev
```
Проверка готовности: откройте `http://localhost:3000/api/health` (ответ `{"status":"ok"}`).

### 6.2. Запуск frontend (Vite + React, порт 5173)

```bash
cd frontend
npm ci
npm run dev
```
После запуска откройте в браузере `http://localhost:5173`.

### 6.3. Проверка сборки и тестов

Для **backend**:
```bash
cd backend
npm run typecheck
npm test
npm run build
npm run start
```
Для **frontend**:
```bash
cd frontend
npm run build
npm run preview
```
Контракт HTTP API описан в файле [docs/api.md](docs/api.md).

---

## 7. Текущее состояние приложения

### Лабораторная работа №1 (Старт проекта):
- [x] Инициализирован базовый каркас приложения с использованием Vite и TypeScript шаблона.
- [x] Настроен репозиторий Git и правила игнорирования `.gitignore`.

### Лабораторная работа №2 (Страницы и навигация):
- [x] Установлена и подключена библиотека `react-router` (декларативный режим маршрутов).
- [x] Описан подробный TypeScript-тип `Movie` (10 полей).
- [x] Подготовлен демонстрационный массив из 6 кинокартин и сериалов.
- [x] Создан переиспользуемый компонент карточки `MovieCard` с типизированными props.
- [x] Реализован единый каркас интерфейса `AppLayout` с навигацией `<NavLink>` и элементом `<Outlet />`.
- [x] Созданы страницы: список (`MoviesPage`), детальная карточка (`MovieDetailsPage`), экран добавления (`NewMoviePage`) и страница 404 (`NotFoundPage`).
- [x] Реализована адаптивная верстка (CSS Grid, flexbox, корректное отображение на ширине от 360px).

### Лабораторная работа №3 (Формы и локальное состояние):
- [x] Состояние списка фильмов (`movies`) поднято в корневой компонент `App.tsx` через `useState` с функцией инициализации.
- [x] Описан тип черновика `MovieDraft = Omit<Movie, 'id'>`.
- [x] Создан переиспользуемый компонент `MovieForm` с управляемыми полями ввода, локальным состоянием черновика и кнопкой отмены (`type="button"`).
- [x] Реализована клиентская валидация формы (название от 2 до 100 знаков, год 1895–2100, рейтинг 1.0–10.0) с выводом ошибок в `<div role="alert">`.
- [x] Реализованы CRUD-операции с соблюдением иммутабельности React-состояния.
- [x] Добавлена фильтрация каталога по статусу просмотра со счетчиками и кнопкой быстрого сброса.
- [x] Реализована раздельная обработка двух пустых состояний (пустой каталог vs пустой фильтр).
- [x] В макете `AppLayout` добавлено визуальное предупреждение о хранении данных в оперативной памяти (сброс при F5).

### Лабораторная работа №4 (Загрузка справочника по HTTP):
- [x] Разработан контракт `Genre` (`id: string`, `name: string`).
- [x] Реализован хук `useGenres` с `AbortController`, флагом `active` и функцией `retry()`.
- [x] В форме `MovieForm` поле жанра заменено на `<select>` с состояниями `loading`, `error`, `empty` и валидацией `canSave`.

### Лабораторная работа №5 (Схема данных и справочник в Supabase):
- [x] Спроектирована реляционная схема в PostgreSQL: публичный справочник `genres` и личная таблица `media_entries`.
- [x] Подготовлена воспроизводимая SQL-миграция `supabase/migrations/202610220001_initial_schema.sql` с PK, FK (`genre_id`), CHECK-ограничениями и настройкой RLS.
- [x] Подготовлен файл начальных данных `supabase/seed.sql` с операцией UPSERT для 7 жанров.
- [x] Установлена клиентская библиотека `@supabase/supabase-js`.
- [x] Создан синглтон клиента `frontend/src/lib/supabase.ts` с валидацией наличия переменных окружения.
- [x] Сервис `frontend/src/services/genres.ts` переведен на чтение из Supabase через SDK (`.from('genres').select('id, name').order('name').abortSignal(signal)`) с сохранением runtime-валидации `parseGenres`.
- [x] В `MovieForm.tsx` добавлена кнопка «🔄 Обновить справочник», позволяющая повторно запросить данные из БД без потери черновика.
- [x] Основные записи фильмов временно остаются в памяти `App.tsx` до внедрения Supabase Auth в ЛР 6.
### Лабораторная работа №6 (Авторизация и изоляция данных):
- [x] Добавлена миграция `supabase/migrations/202612080001_media_entries_owner_policies.sql` со значением по умолчанию `owner_id = auth.uid()`, правами для `authenticated` и четырьмя отдельными RLS-политиками (`select`, `insert`, `update`, `delete`).
- [x] Реализован хук `frontend/src/hooks/useAuth.ts` (состояния `checking`, `guest`, `authenticated`) с подпиской `onAuthStateChange` и восстановлением сессии `getSession()`.
- [x] Добавлена страница входа и регистрации `frontend/src/pages/AuthPage.tsx` (подтверждение-aware `signUp`, `signInWithPassword`, сохранение `email` при ошибке).
- [x] Добавлен компонент защиты маршрутов `frontend/src/components/RequireAuth.tsx` и кнопка выхода `signOut({ scope: 'local' })` в `AppLayout.tsx`.
- [x] Создан сервис `frontend/src/services/movies.ts` с маппингом `MovieRow` <-> `Movie` и CRUD-операциями в `media_entries`.
- [x] Личный список фильмов загружается из Supabase для текущего `session.user.id`, очищается при выходе и смене аккаунта, сохраняется после перезагрузки.

### Лабораторная работа №7 (Фильтры БД, связи и дочерние заметки):
- [x] Добавлена миграция `supabase/migrations/202612140001_media_filters_and_reviews.sql` с уточнением FK `media_entries_genre_id_fkey` (`on update cascade on delete restrict`), индексами `media_entries_owner_status_idx`, `media_entries_genre_id_idx` и таблицей личных заметок `public.media_reviews` (`on delete cascade`, RLS-политика вставки с проверкой родителя через `exists`).
- [x] В `frontend/src/services/movies.ts` добавлен вложенный `select` `genres(id, name)`, метод `getMovieById` и серверная фильтрация (`ilike` по названию, `eq` по `status` и `genre_id`).
- [x] Добавлена панель фильтров `frontend/src/components/MovieFiltersForm.tsx` с локальным черновиком, применением по отправке формы и кнопкой сброса.
- [x] В `MoviesPage.tsx` разделены пустые состояния (пустой каталог vs отсутствие совпадений по фильтрам) и состояние ошибки.
- [x] В `MovieDetailsPage.tsx` и `frontend/src/services/reviews.ts` реализованы просмотр, добавление и удаление личных заметок к фильму (`media_reviews`).

### Лабораторная работа №8 (Node API и экран сводки):
- [x] Создан отдельный пакет `backend` (Node.js, TypeScript, Express, `cors`, `tsx`) с `backend/package-lock.json`, `backend/tsconfig.json` (ESM, `NodeNext`, `strict: true`) и `backend/.env.example`.
- [x] Реализован сервер (`backend/src/app.ts`, `backend/src/index.ts`) с CORS для `FRONTEND_ORIGIN`, `express.json({ limit: '100kb' })`, маршрутами `GET /api/health` и `POST /api/summary/movies`, а также единым форматом ошибок `400`/`404`/`500` без stack trace.
- [x] Вынесена чистая функция `calculateMovieSummary` и runtime-валидатор `parseSummaryBody` в `backend/src/summary.ts` (возвращает `total`, `watched`, `averageRating`).
- [x] Добавлены модульные и HTTP-тесты в `backend/src/summary.test.ts` на `node:test` и `node:assert/strict`.
- [x] В `frontend/src/services/summary.ts` и `frontend/src/pages/SummaryPage.tsx` подключён экран сводки (`/summary`) с состояниями `idle`, `pending`, `success` (с пометкой устаревания при изменении списка) и `error` при остановке backend.
- [x] Подготовлена документация контракта API в `docs/api.md`.

---

## 8. Использование ИИ-ассистента

При выполнении лабораторных работ ИИ-ассистент использовался для:
- Консультации по структуре проекта и файлам конфигурации Vite/TypeScript/React Router/Supabase.
- Проектирования реляционной схемы PostgreSQL (`genres`, `media_entries`), внешних ключей и политик RLS.
- Проектирования типов данных (`Movie`, `MovieDraft`, `Genre`) и единой формы `MovieForm`.
- Разбора концепций безопасности (публичные vs приватные ключи, GRANT vs RLS).
- Подготовки сценариев тестирования краевых случаев и воспроизводимости сборки.

Все этапы проверены автором в рабочей среде.
