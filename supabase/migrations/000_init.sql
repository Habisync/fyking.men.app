create extension if not exists postgis;

create type if not exists hiv_status as enum ('HIV-', 'HIV- on PrEP','U=U','HIV+');
create type if not exists role_kind  as enum ('top','vers_top','vers','vers_bottom','bottom','no_penetration');

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (length(username) between 3 and 30),
  display_name text,
  bio text,
  birthdate date,
  pronouns text,
  hiv hiv_status,
  body_hair text,
  cock_size text,
  role role_kind,
  tribes text[] default '{}',
  practices text[] default '{}',
  meeting_places text[] default '{}',
  location geography(Point,4326),
  city text, region text, country text,
  distance_privacy text default 'band' check (distance_privacy in ('off','band','city','country')),
  incognito boolean default false,
  pro boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  is_private boolean default false,
  created_at timestamptz default now()
);

create table if not exists views (
  viewer uuid not null references auth.users(id) on delete cascade,
  viewed uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (viewer, viewed, created_at)
);

create table if not exists blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (blocker, blocked)
);

create table if not exists favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('like','super','recommend','interested')),
  created_at timestamptz default now(),
  primary key (user_id, target_id, kind)
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references auth.users(id),
  b uuid not null references auth.users(id),
  created_at timestamptz default now(),
  unique(a,b)
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  convo uuid not null references conversations(id) on delete cascade,
  sender uuid not null references auth.users(id),
  body text,
  translated_from text,
  media_urls text[] default '{}',
  created_at timestamptz default now(),
  read_at timestamptz
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  host uuid references auth.users(id) on delete set null,
  title text not null,
  category text,
  starts_at timestamptz not null,
  location_name text,
  location geography(Point,4326),
  capacity int,
  created_at timestamptz default now()
);

create table if not exists event_attendees (
  event_id uuid references events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  status text check (status in ('going','interested','declined')),
  primary key (event_id, user_id)
);

create table if not exists ai_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  auto_reply boolean default false,
  quick_replies boolean default true,
  auto_translate boolean default false,
  smart_suggestions boolean default true,
  schedule jsonb default '[]'::jsonb
);

create index if not exists profiles_loc_gix on profiles using gist(location);
create index if not exists messages_convo_created_idx on messages (convo, created_at desc);
create index if not exists events_loc_gix on events using gist(location);

alter table profiles enable row level security;
create policy "profiles read" on profiles for select using (true);
create policy "profiles self update" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

alter table photos enable row level security;
create policy "photos owner" on photos for all using (auth.uid() = user_id);

alter table messages enable row level security;
create policy "messages participants" on messages for select using (exists(select 1 from conversations c where c.id=messages.convo and (c.a=auth.uid() or c.b=auth.uid())));
create policy "messages sender"  on messages for insert with check (sender=auth.uid());

alter table conversations enable row level security;
create policy "conv read" on conversations for select using (a=auth.uid() or b=auth.uid());
create policy "conv write" on conversations for insert with check (a=auth.uid() or b=auth.uid());
