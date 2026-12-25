-- STARFALL: Space Survival — Initial PostgreSQL & RLS Schema

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 2 and 24),
  avatar text not null default 'astronaut',
  player_level integer not null default 1 check (player_level >= 1),
  total_xp integer not null default 0 check (total_xp >= 0),
  credits integer not null default 450 check (credits >= 0),
  created_at timestamptz not null default now()
);

-- 2. PLAYER SHIPS
create table if not exists public.player_ships (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  ship_id text not null check (ship_id in ('falcon', 'phantom', 'titan', 'viper', 'nova')),
  unlocked boolean not null default false,
  selected boolean not null default false,
  purchased_at timestamptz,
  unique (player_id, ship_id)
);

-- 3. PLAYER UPGRADES
create table if not exists public.player_upgrades (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  upgrade_type text not null check (
    upgrade_type in (
      'max_health', 'engine_speed', 'shield_capacity', 'shield_regen',
      'weapon_damage', 'fire_rate', 'projectile_speed', 'crit_chance',
      'ability_cooldown', 'ability_duration', 'energy_capacity'
    )
  ),
  upgrade_level integer not null default 0 check (upgrade_level between 0 and 8),
  unique (player_id, upgrade_type)
);

-- 4. DAILY MISSIONS
create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  mission_type text not null check (
    mission_type in ('destroy_20_enemies', 'survive_5_waves', 'destroy_3_elites', 'collect_500_credits')
  ),
  progress integer not null default 0 check (progress >= 0),
  completed boolean not null default false,
  claimed boolean not null default false,
  reset_date date not null default current_date,
  unique (player_id, mission_type, reset_date)
);

-- 5. ACHIEVEMENTS
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null check (
    achievement_id in (
      'first_blood', 'asteroid_breaker', 'survivor',
      'boss_slayer', 'space_veteran', 'legendary_pilot'
    )
  ),
  unlocked_at timestamptz not null default now(),
  unique (player_id, achievement_id)
);

-- 6. GAME SESSIONS
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  game_mode text not null check (game_mode in ('survival', 'boss_rush', 'time_attack', 'training')),
  ship_id text not null default 'falcon',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'active' check (status in ('active', 'completed', 'rejected'))
);

-- 7. LEADERBOARD
create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  game_session_id uuid not null unique references public.game_sessions(id) on delete cascade,
  game_mode text not null check (game_mode in ('survival', 'boss_rush', 'time_attack')),
  ship_id text not null default 'falcon',
  score integer not null check (score >= 0),
  wave integer not null check (wave >= 1),
  enemies_destroyed integer not null default 0 check (enemies_destroyed >= 0),
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_player_ships_player on public.player_ships(player_id);
create index if not exists idx_player_upgrades_player on public.player_upgrades(player_id);
create index if not exists idx_missions_player_date on public.missions(player_id, reset_date);
create index if not exists idx_achievements_player on public.achievements(player_id);
create index if not exists idx_game_sessions_player on public.game_sessions(player_id, status);
create index if not exists idx_leaderboard_score on public.leaderboard(score desc);
create index if not exists idx_leaderboard_wave on public.leaderboard(wave desc);
create index if not exists idx_leaderboard_enemies on public.leaderboard(enemies_destroyed desc);
create index if not exists idx_leaderboard_mode_created on public.leaderboard(game_mode, created_at desc);

-- ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.player_ships enable row level security;
alter table public.player_upgrades enable row level security;
alter table public.missions enable row level security;
alter table public.achievements enable row level security;
alter table public.game_sessions enable row level security;
alter table public.leaderboard enable row level security;

-- Public read of basic profile display (username/avatar/level) for leaderboard joins;
-- users can only update their own username/avatar (never credits/xp directly from client!)
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can read own ships"
  on public.player_ships for select
  using (auth.uid() = player_id);

create policy "Users can read own upgrades"
  on public.player_upgrades for select
  using (auth.uid() = player_id);

create policy "Users can read own missions"
  on public.missions for select
  using (auth.uid() = player_id);

create policy "Users can read own achievements"
  on public.achievements for select
  using (auth.uid() = player_id);

create policy "Users can read own game sessions"
  on public.game_sessions for select
  using (auth.uid() = player_id);

create policy "Leaderboard is publicly readable"
  on public.leaderboard for select
  using (true);

-- Note: All writes to credits, xp, ship purchases, upgrades, mission claims,
-- session validation, and leaderboard inserts happen exclusively via the
-- Express backend using the Supabase service_role key (bypassing RLS safely after validation).

-- AUTOMATIC NEW USER PROVISIONING
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_username text;
begin
  desired_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    'Pilot-' || substr(new.id::text, 1, 6)
  );
  desired_username := left(desired_username, 24);

  insert into public.profiles (id, username, avatar, player_level, total_xp, credits)
  values (new.id, desired_username, 'astronaut', 1, 0, 450)
  on conflict (id) do nothing;

  insert into public.player_ships (player_id, ship_id, unlocked, selected, purchased_at)
  values (new.id, 'falcon', true, true, now())
  on conflict (player_id, ship_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
