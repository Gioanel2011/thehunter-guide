-- ============================================================================
-- TheHunter Field Guide · Supabase-Schema
-- Ausführen im Supabase-Dashboard unter "SQL Editor" → "New query" → einfügen
-- → "Run". Das Skript ist mehrfach ausführbar (idempotent).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Text-Normalisierung für den Schimpfwortfilter
--    Kleinschreibung, Umlaute, Leetspeak (4→a, 3→e, 1→i, 0→o, 5→s, @→a,
--    $→s, !→i, €→e), Sonderzeichen entfernen, Doppelbuchstaben zusammenfassen.
-- ---------------------------------------------------------------------------
create or replace function public.normalize_text(input text)
returns text
language sql
immutable
as $$
  select regexp_replace(
           regexp_replace(
             translate(lower(coalesce(input, '')), 'äöüß4@31!0€5', 'aouseaaiioes'),
             '[^a-z]', '', 'g'
           ),
           '(.)\1+', '\1', 'g'
         );
$$;

create table if not exists public.banned_words (
  word       text primary key,
  normalized text generated always as (public.normalize_text(word)) stored
);

-- Maskiert Treffer in einer Nachricht: erster Buchstabe bleibt, Rest wird "*"
create or replace function public.filter_message(input text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  tokens     text[];
  out_parts  text[] := '{}';
  token      text;
  norm       text;
  keep       text;
  hit        text;
begin
  if input is null then
    return null;
  end if;

  tokens := regexp_split_to_array(trim(input), '\s+');

  foreach token in array tokens loop
    keep := token;
    norm := public.normalize_text(token);

    if char_length(norm) >= 3 then
      select b.normalized
        into hit
        from public.banned_words b
       where char_length(b.normalized) >= 3
         and (
           -- kurze Wörter nur als ganzes Wort, längere auch in Zusammensetzungen
           case when char_length(b.normalized) >= 5
                then position(b.normalized in norm) > 0
                else b.normalized = norm
           end
         )
       limit 1;

      if hit is not null then
        keep := left(token, 1) || repeat('*', greatest(char_length(token) - 1, 1));
      end if;
    end if;

    out_parts := out_parts || keep;
  end loop;

  return array_to_string(out_parts, ' ');
end;
$$;

-- ---------------------------------------------------------------------------
-- 2) Profile
-- ---------------------------------------------------------------------------
create or replace function public.gen_friend_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  attempt int := 0;
begin
  loop
    attempt := attempt + 1;
    candidate := '';
    for i in 1..8 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    candidate := substr(candidate, 1, 4) || '-' || substr(candidate, 5, 4);
    exit when not exists (select 1 from public.profiles p where p.friend_code = candidate);
    exit when attempt > 20;
  end loop;
  return candidate;
end;
$$;

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null,
  display_name text not null,
  friend_code  text not null default public.gen_friend_code(),
  color        text not null default '#d9ad62',
  avatar_url   text,
  last_seen    timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  constraint profiles_username_len check (char_length(username) between 3 and 24),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_.-]+$'),
  constraint profiles_display_len check (char_length(display_name) between 1 and 32),
  constraint profiles_friend_code_format check (friend_code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$')
);

create unique index if not exists profiles_username_unique on public.profiles (lower(username));
create unique index if not exists profiles_friend_code_unique on public.profiles (friend_code);

-- ---------------------------------------------------------------------------
-- 3) Freundschaften, Blockierungen, Zugriffs-Helfer
-- ---------------------------------------------------------------------------
create table if not exists public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester    uuid not null references auth.users (id) on delete cascade,
  addressee    uuid not null references auth.users (id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  constraint friendships_no_self check (requester <> addressee)
);

create unique index if not exists friendships_pair_unique
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table if not exists public.blocks (
  blocker    uuid not null references auth.users (id) on delete cascade,
  blocked    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  constraint blocks_no_self check (blocker <> blocked)
);

create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
     where f.status = 'accepted'
       and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks bl
     where (bl.blocker = a and bl.blocked = b) or (bl.blocker = b and bl.blocked = a)
  );
$$;

-- ---------------------------------------------------------------------------
-- 4) Privater Chat (1:1) – Text wird serverseitig gefiltert
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  sender     uuid not null references auth.users (id) on delete cascade,
  recipient  uuid not null references auth.users (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  read_at    timestamptz,
  constraint messages_no_self check (sender <> recipient),
  constraint messages_body_len check (char_length(body) between 1 and 1000)
);

create index if not exists messages_pair_idx
  on public.messages (sender, recipient, created_at desc);
create index if not exists messages_recipient_idx
  on public.messages (recipient, read_at);

alter table public.messages replica identity full;

create or replace function public.messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.body := public.filter_message(new.body);
  if char_length(trim(new.body)) = 0 then
    raise exception 'Nachricht ist leer.';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_filter_trigger on public.messages;
create trigger messages_filter_trigger
  before insert on public.messages
  for each row execute function public.messages_before_insert();

-- ---------------------------------------------------------------------------
-- 5) Online-Lobbys (Challenge)
-- ---------------------------------------------------------------------------
create table if not exists public.lobbies (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  host       uuid not null references auth.users (id) on delete cascade,
  title      text not null default 'Challenge',
  mode       text not null default 'points' check (mode in ('points', 'rounds')),
  reserve_id text,
  is_public  boolean not null default false,
  status     text not null default 'lobby' check (status in ('lobby', 'running', 'finished')),
  state      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lobbies_public_idx
  on public.lobbies (is_public, status, updated_at desc);

create table if not exists public.lobby_players (
  lobby_id     uuid not null references public.lobbies (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  color        text not null default '#d9ad62',
  joined_at    timestamptz not null default now(),
  primary key (lobby_id, user_id)
);

create table if not exists public.lobby_entries (
  id             text primary key,
  lobby_id       uuid not null references public.lobbies (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  round_id       text not null,
  animal_id      text not null,
  medal          text not null default 'none' check (medal in ('none', 'silver', 'gold', 'diamond', 'greatOne')),
  fur_name       text,
  fur_rarity     text,
  trophy_score   numeric,
  time_minutes   integer not null default 0,
  created_at     timestamptz not null default now()
);

create index if not exists lobby_entries_lobby_idx
  on public.lobby_entries (lobby_id, created_at);

create or replace function public.is_lobby_member(p_lobby uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.lobby_players lp
     where lp.lobby_id = p_lobby and lp.user_id = p_user
  );
$$;

-- ---------------------------------------------------------------------------
-- 6) Cloud-Sync der persönlichen Daten (Tracker, Favoriten, Pins)
-- ---------------------------------------------------------------------------
create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  payload    jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7) Meldungen (Chat-Report)
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id         uuid primary key default gen_random_uuid(),
  reporter   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target     uuid not null references auth.users (id) on delete cascade,
  message_id uuid references public.messages (id) on delete set null,
  reason     text not null default 'unangemessen',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8) Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.friendships   enable row level security;
alter table public.blocks        enable row level security;
alter table public.messages      enable row level security;
alter table public.lobbies       enable row level security;
alter table public.lobby_players enable row level security;
alter table public.lobby_entries enable row level security;
alter table public.user_data     enable row level security;
alter table public.reports       enable row level security;
alter table public.banned_words  enable row level security;

-- Profile: alle Angemeldeten dürfen lesen (Suche nach Name/Code), nur eigene ändern
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles
  for delete to authenticated using (id = auth.uid());

-- Freundschaften: nur eigene Zeilen sichtbar, Anfragen nur im eigenen Namen
drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships
  for select to authenticated
  using (requester = auth.uid() or addressee = auth.uid());

drop policy if exists friendships_insert on public.friendships;
create policy friendships_insert on public.friendships
  for insert to authenticated
  with check (
    requester = auth.uid()
    and status = 'pending'
    and not public.is_blocked(requester, addressee)
  );

drop policy if exists friendships_update on public.friendships;
create policy friendships_update on public.friendships
  for update to authenticated
  using (addressee = auth.uid() or requester = auth.uid())
  with check (addressee = auth.uid() or requester = auth.uid());

drop policy if exists friendships_delete on public.friendships;
create policy friendships_delete on public.friendships
  for delete to authenticated
  using (requester = auth.uid() or addressee = auth.uid());

-- Blockierungen: nur eigene
drop policy if exists blocks_all on public.blocks;
create policy blocks_all on public.blocks
  for all to authenticated
  using (blocker = auth.uid())
  with check (blocker = auth.uid());

-- Nachrichten: nur Sender/Empfänger; schreiben nur an bestätigte Freunde ohne Blockade
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select to authenticated
  using (sender = auth.uid() or recipient = auth.uid());

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    sender = auth.uid()
    and public.are_friends(sender, recipient)
    and not public.is_blocked(sender, recipient)
  );

drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages
  for update to authenticated
  using (recipient = auth.uid())
  with check (recipient = auth.uid());

drop policy if exists messages_delete on public.messages;
create policy messages_delete on public.messages
  for delete to authenticated
  using (sender = auth.uid() or recipient = auth.uid());

-- Lobbys: öffentliche sichtbar, private nur für Mitglieder; Host darf ändern
drop policy if exists lobbies_select on public.lobbies;
create policy lobbies_select on public.lobbies
  for select to authenticated
  using (is_public or host = auth.uid() or public.is_lobby_member(id, auth.uid()));

drop policy if exists lobbies_insert on public.lobbies;
create policy lobbies_insert on public.lobbies
  for insert to authenticated
  with check (host = auth.uid());

drop policy if exists lobbies_update on public.lobbies;
create policy lobbies_update on public.lobbies
  for update to authenticated
  using (host = auth.uid())
  with check (host = auth.uid());

drop policy if exists lobbies_delete on public.lobbies;
create policy lobbies_delete on public.lobbies
  for delete to authenticated using (host = auth.uid());

-- Lobby-Mitglieder: sichtbar für Mitglieder, Eintritt nur selbst
drop policy if exists lobby_players_select on public.lobby_players;
create policy lobby_players_select on public.lobby_players
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_lobby_member(lobby_id, auth.uid())
    or exists (select 1 from public.lobbies l where l.id = lobby_id and l.is_public)
  );

drop policy if exists lobby_players_insert on public.lobby_players;
create policy lobby_players_insert on public.lobby_players
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists lobby_players_delete on public.lobby_players;
create policy lobby_players_delete on public.lobby_players
  for delete to authenticated using (user_id = auth.uid());

-- Erlegungen: nur Mitglieder, nur eigene Zeilen schreiben/löschen
drop policy if exists lobby_entries_select on public.lobby_entries;
create policy lobby_entries_select on public.lobby_entries
  for select to authenticated
  using (public.is_lobby_member(lobby_id, auth.uid()));

drop policy if exists lobby_entries_insert on public.lobby_entries;
create policy lobby_entries_insert on public.lobby_entries
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_lobby_member(lobby_id, auth.uid()));

drop policy if exists lobby_entries_delete on public.lobby_entries;
create policy lobby_entries_delete on public.lobby_entries
  for delete to authenticated using (user_id = auth.uid());

-- Cloud-Sync: ausschließlich eigene Daten
drop policy if exists user_data_all on public.user_data;
create policy user_data_all on public.user_data
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Meldungen: nur selbst abschicken und eigene einsehen
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select to authenticated using (reporter = auth.uid());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert to authenticated with check (reporter = auth.uid());

-- ---------------------------------------------------------------------------
-- 9) Lobby beitreten / Lobbys finden (SECURITY DEFINER, damit der Code reicht)
-- ---------------------------------------------------------------------------
create or replace function public.join_lobby(p_code text, p_display_name text default 'Spieler')
returns public.lobbies
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.lobbies;
  player_count int;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet.';
  end if;

  select * into target from public.lobbies l
   where upper(l.code) = upper(trim(p_code))
   limit 1;

  if target.id is null then
    raise exception 'Keine Lobby mit diesem Code gefunden.';
  end if;

  if target.status = 'finished' then
    raise exception 'Diese Lobby ist bereits beendet.';
  end if;

  select count(*) into player_count from public.lobby_players lp where lp.lobby_id = target.id;

  if not public.is_lobby_member(target.id, auth.uid()) and player_count >= 4 then
    raise exception 'Die Lobby ist voll (maximal 4 Spieler).';
  end if;

  insert into public.lobby_players (lobby_id, user_id, display_name)
  values (target.id, auth.uid(), left(coalesce(p_display_name, 'Spieler'), 32))
  on conflict (lobby_id, user_id) do nothing;

  return target;
end;
$$;

revoke all on function public.join_lobby(text, text) from public, anon;
grant execute on function public.join_lobby(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10) Konto löschen (löscht Auth-Nutzer und per CASCADE alle eigenen Daten)
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet.';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 11) Realtime für Chat und Lobbys
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['messages', 'friendships', 'lobbies', 'lobby_players', 'lobby_entries'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception
      when duplicate_object then null;
      when others then null;
    end;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 12) Grundrechte
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.banned_words from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 13) Schimpfwortliste (DE + EN, normalisiert passend zum Filter)
-- ---------------------------------------------------------------------------
insert into public.banned_words (word) values
  ('arsch'), ('arschlöcher'), ('arschloch'), ('arschgeige'), ('arschgesicht'),
  ('scheiße'), ('scheisse'), ('scheiss'), ('beschissen'), ('verschissen'), ('scheißkerl'),
  ('wichser'), ('wixer'), ('wichse'), ('abwichsen'),
  ('hurensohn'), ('hurensöhne'), ('hurentochter'), ('hure'), ('nutte'), ('fotze'), ('fotzen'),
  ('schwuchtel'), ('missgeburt'), ('spast'), ('spasti'), ('spastisch'), ('behindert'), ('behindi'),
  ('fick'), ('ficken'), ('gefickt'), ('ficker'), ('verfickt'), ('fotzenlecker'),
  ('kacke'), ('kackbratze'), ('kacken'), ('verkackt'), ('pisser'), ('pissen'), ('pisse'),
  ('mistkerl'), ('drecksau'), ('dreckstück'), ('schweinehund'), ('schwanz'), ('penner'),
  ('idiot'), ('vollidiot'), ('trottel'), ('blödmann'), ('warmduscher'),
  ('fuck'), ('fucks'), ('fucker'), ('fucking'), ('motherfucker'), ('clusterfuck'),
  ('shit'), ('shitty'), ('bullshit'), ('asshole'), ('asshat'), ('dumbass'), ('jackass'),
  ('bastard'), ('bitch'), ('bitches'), ('sonofabitch'),
  ('cunt'), ('prick'), ('pussy'), ('whore'), ('slut'), ('skank'), ('twat'),
  ('dickhead'), ('dickface'), ('dumbfuck'),
  ('retard'), ('retarded'), ('faggot'), ('fag'), ('tranny'),
  ('nigger'), ('nigga'), ('kike'), ('spic'), ('chink'), ('wetback')
on conflict (word) do nothing;
