-- Выполните в Supabase → SQL Editor (или supabase db push).
-- Профили, прогресс, публичный лидерборд (только опубликованные партии).

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  school text not null,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  school text not null,
  best_time_seconds int,
  games_played int not null default 0,
  total_score bigint not null default 0,
  current_grid jsonb,
  current_fixed jsonb,
  current_solution jsonb,
  difficulty text,
  hints_left int,
  elapsed_seconds int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  school text not null,
  time_seconds int not null,
  points int not null,
  created_at timestamptz not null default now()
);

create index if not exists user_progress_school_idx on public.user_progress (school);
create index if not exists leaderboard_school_idx on public.leaderboard_entries (school);
create index if not exists leaderboard_time_idx on public.leaderboard_entries (time_seconds);

alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;
alter table public.leaderboard_entries enable row level security;

create policy "profiles_select_public"
  on public.profiles for select using (true);

create policy "profiles_insert_own"
  on public.profiles for insert with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update using (auth.uid() = id);

create policy "user_progress_select_own"
  on public.user_progress for select using (auth.uid() = user_id);

create policy "user_progress_insert_own"
  on public.user_progress for insert with check (auth.uid() = user_id);

create policy "user_progress_update_own"
  on public.user_progress for update using (auth.uid() = user_id);

create policy "leaderboard_select_public"
  on public.leaderboard_entries for select using (true);

create policy "leaderboard_insert_own"
  on public.leaderboard_entries for insert with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sch text;
begin
  sch := coalesce(new.raw_user_meta_data ->> 'school', 'Не указано');
  insert into public.profiles (id, school, display_name)
  values (
    new.id,
    sch,
    coalesce(split_part(new.email, '@', 1), 'Игрок')
  )
  on conflict (id) do nothing;

  insert into public.user_progress (user_id, school)
  values (new.id, sch)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
