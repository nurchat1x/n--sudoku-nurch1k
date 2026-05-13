# SudokuLab

SudokuLab — веб-приложение на Next.js (App Router) с судоку 9×9, таймером, подсказками, авторизацией Supabase, сохранением прогресса и лидербордом (в том числе топ школ Алматы).

## Возможности

- Судоку 9×9: ввод 1–9, очистка, перемещение стрелками, управление мышью/тачем
- Таймер партии и окно победы с публикацией результата (для авторизованных)
- Подсказки с объяснениями (hint coach)
- Авторизация/регистрация через Supabase (email + пароль)
- Профиль игрока: школа/организация (нужно для школьного топа Алматы)
- Сохранение прогресса партии (для авторизованных пользователей)
- Лидерборд:
  - глобальный топ партий по времени
  - топ школ Алматы по сумме очков

## Технологии

- Next.js 15 (Webpack)
- React 19
- TypeScript 5
- Tailwind CSS 4
- Supabase: `@supabase/ssr`, `@supabase/supabase-js`

## Требования

- Node.js (рекомендуется LTS) и npm

Проверка:

```bash
node -v
npm -v
```

## Быстрый старт

Установка зависимостей:

```bash
npm install
```

Создай `.env.local` (в корне, рядом с `package.json`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Запуск в dev-режиме:

```bash
npm run dev
```

Обычно это `http://localhost:3000`.

## Настройка Supabase (таблицы, триггеры, RLS)

Проект ожидает следующие таблицы в `public`:

- `profiles` (школа/имя)
- `user_progress` (прогресс, лучший результат, очки)
- `leaderboard_entries` (публичные записи лидерборда)

SQL-миграция лежит здесь:

- [supabase/migrations/001_init.sql](file:///c:/Users/Lenovo/OneDrive/Desktop/Sudoku/supabase/migrations/001_init.sql)

Применение:

1. Supabase Dashboard → SQL Editor
2. Вставь содержимое `001_init.sql` и выполни
3. Если PostgREST ругается на кэш схемы, сделай в Supabase: Settings → API → Reload schema cache

## Как играть

1. Выбери ячейку кликом/тапом
2. Введи цифру 1–9 на клавиатуре или нажми кнопку 1–9 под полем
3. Очистка: Backspace/Delete или кнопка «Очистить»
4. Перемещение: стрелки
5. Подсказка: кнопка «Подсказка» (ограниченное количество)

## Как работает лидерборд и очки

- После победы авторизованный игрок может нажать «Опубликовать в лидерборд»
- Очки считаются на сервере по времени (чем быстрее — тем больше)
- Вкладка «Топ школ Алматы» суммирует очки по школам, фильтруя только корректные названия школ Алматы (список в `src/constants/almaty-schools.ts`)

## Диагностика

Проверка, что переменные окружения подхватились:

- `http://localhost:3000/api/env-check`

Если там `hasUrl: false` или `hasAnonKey: false`:

- убедись, что `.env.local` лежит в корне проекта
- останови dev-сервер, удали `.next`, запусти `npm run dev` заново

### Скрипт “починить dev-запуск” (Windows)

В корне есть скрипт, который:

- очищает переменные окружения текущего терминала
- перезаписывает `.env.local`
- удаляет `.next`
- запускает `npm run dev`

Файл: [reset-dev.ps1](file:///c:/Users/Lenovo/OneDrive/Desktop/Sudoku/reset-dev.ps1)

Запуск:

```powershell
powershell -ExecutionPolicy Bypass -File .\reset-dev.ps1
```

## Безопасность ключей Supabase

- В `.env.local` используются только публичные значения: `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon public)
- Никогда не добавляй `service_role` ключ в `NEXT_PUBLIC_*` и не используй его в браузере

## Структура проекта

```
Sudoku/
├── src/
│   ├── app/
│   │   ├── actions/          # server actions (сохранение/публикация)
│   │   ├── api/env-check/    # диагностика env
│   │   ├── leaderboard/      # страницы лидерборда
│   │   ├── login/            # вход
│   │   ├── register/         # регистрация
│   │   ├── layout.tsx        # корневой layout + навбар
│   │   └── page.tsx          # игра
│   ├── components/           # UI и логика игры
│   ├── constants/            # факты, список школ Алматы
│   └── lib/                  # sudoku engine + supabase clients
├── supabase/migrations/      # SQL для таблиц и RLS
└── reset-dev.ps1             # Windows helper для dev-запуска
```

## Лицензия

Частный проект.
