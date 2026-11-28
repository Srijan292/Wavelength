-- Run this whole file once in your Supabase project's SQL editor
-- (Dashboard -> SQL Editor -> New query -> paste -> Run). It is safe to re-run.

-- ─────────────────────────────────────────────────────────
-- 1. Songs table
-- ─────────────────────────────────────────────────────────
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  artist text,
  album text,
  genre text,
  duration double precision, -- seconds
  storage_path text not null, -- path inside the "songs" storage bucket
  thumbnail_path text, -- path inside the "thumbnails" bucket
  created_at timestamptz not null default now()
);

-- Upgrade path for projects that already ran the v1-v4 schema.
alter table public.songs add column if not exists genre text;

-- Data limits so malformed or oversized text never enters the table.
alter table public.songs drop constraint if exists songs_title_length;
alter table public.songs add constraint songs_title_length
  check (char_length(btrim(title)) between 1 and 200);

alter table public.songs drop constraint if exists songs_artist_length;
alter table public.songs add constraint songs_artist_length
  check (artist is null or char_length(artist) <= 200);

alter table public.songs drop constraint if exists songs_album_length;
alter table public.songs add constraint songs_album_length
  check (album is null or char_length(album) <= 200);

alter table public.songs drop constraint if exists songs_genre_length;
alter table public.songs add constraint songs_genre_length
  check (genre is null or char_length(genre) <= 100);

alter table public.songs drop constraint if exists songs_duration_non_negative;
alter table public.songs add constraint songs_duration_non_negative
  check (duration is null or duration >= 0);

create index if not exists songs_user_id_idx on public.songs (user_id);

alter table public.songs enable row level security;

drop policy if exists "Users can view their own songs" on public.songs;
create policy "Users can view their own songs"
  on public.songs for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own songs" on public.songs;
create policy "Users can insert their own songs"
  on public.songs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own songs" on public.songs;
create policy "Users can update their own songs"
  on public.songs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own songs" on public.songs;
create policy "Users can delete their own songs"
  on public.songs for delete
  to authenticated
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────
-- 2. Favorites table
-- ─────────────────────────────────────────────────────────
create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

create index if not exists favorites_user_id_idx on public.favorites (user_id);

alter table public.favorites enable row level security;

drop policy if exists "Users can view their own favorites" on public.favorites;
create policy "Users can view their own favorites"
  on public.favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own favorites" on public.favorites;
create policy "Users can insert their own favorites"
  on public.favorites for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.songs s
      where s.id = song_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their own favorites" on public.favorites;
create policy "Users can delete their own favorites"
  on public.favorites for delete
  to authenticated
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────
-- 2b. Playlists & Playlist Songs tables
-- ─────────────────────────────────────────────────────────
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.playlists drop constraint if exists playlists_name_length;
alter table public.playlists add constraint playlists_name_length
  check (char_length(btrim(name)) between 1 and 120);

create index if not exists playlists_user_id_idx on public.playlists (user_id);

alter table public.playlists enable row level security;

drop policy if exists "Users can view their own playlists" on public.playlists;
create policy "Users can view their own playlists"
  on public.playlists for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own playlists" on public.playlists;
create policy "Users can insert their own playlists"
  on public.playlists for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own playlists" on public.playlists;
create policy "Users can update their own playlists"
  on public.playlists for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own playlists" on public.playlists;
create policy "Users can delete their own playlists"
  on public.playlists for delete
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.playlist_songs (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, song_id)
);

create index if not exists playlist_songs_playlist_id_idx on public.playlist_songs (playlist_id);

alter table public.playlist_songs enable row level security;

drop policy if exists "Users can view their own playlist songs" on public.playlist_songs;
create policy "Users can view their own playlist songs"
  on public.playlist_songs for select
  to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert their own playlist songs" on public.playlist_songs;
create policy "Users can insert their own playlist songs"
  on public.playlist_songs for insert
  to authenticated
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
    and exists (
      select 1 from public.songs s
      where s.id = song_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their own playlist songs" on public.playlist_songs;
create policy "Users can delete their own playlist songs"
  on public.playlist_songs for delete
  to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────
-- 3. Storage buckets & limits
--    "songs" is private (50 MB max audio).
--    "thumbnails" is public-read (1 MB max cover art).
-- ─────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'songs',
  'songs',
  false,
  52428800,
  array[
    'audio/mpeg',
    'audio/mp4',
    'audio/aac',
    'audio/wav',
    'audio/x-wav',
    'audio/flac',
    'audio/ogg',
    'audio/webm',
    'audio/opus'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'thumbnails',
  'thumbnails',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Files are stored as "<user_id>/<filename>", so the first folder name is the owner.

drop policy if exists "Users can upload songs to their own folder" on storage.objects;
create policy "Users can upload songs to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'songs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read their own songs" on storage.objects;
create policy "Users can read their own songs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'songs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own songs" on storage.objects;
create policy "Users can delete their own songs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'songs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload thumbnails to their own folder" on storage.objects;
create policy "Users can upload thumbnails to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own thumbnails" on storage.objects;
create policy "Users can update their own thumbnails"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own thumbnails" on storage.objects;
create policy "Users can delete their own thumbnails"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Anyone can view thumbnails" on storage.objects;
create policy "Anyone can view thumbnails"
  on storage.objects for select
  to public
  using (bucket_id = 'thumbnails');
