-- Выполнить целиком в Supabase → SQL Editor → New query → Run

create table if not exists sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game text not null check (game in ('memory_matrix','quick_math','stroop','nback')),
  score numeric not null,
  accuracy numeric,            -- доля верных ответов, 0..1
  duration_ms int,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_game_idx on sessions (user_id, game, created_at);

-- Row Level Security: каждый видит и пишет только свои строки
alter table sessions enable row level security;

drop policy if exists "own select" on sessions;
drop policy if exists "own insert" on sessions;
create policy "own select" on sessions for select using (auth.uid() = user_id);
create policy "own insert" on sessions for insert with check (auth.uid() = user_id);

-- Обезличенная общая статистика для главной страницы
create or replace function public_stats()
returns table(game text, sessions bigint, players bigint)
language sql security definer set search_path = public as $$
  select s.game, count(*), count(distinct s.user_id) from sessions s group by s.game
  union all
  select 'all', count(*), count(distinct s.user_id) from sessions s;
$$;

grant execute on function public_stats() to anon, authenticated;
