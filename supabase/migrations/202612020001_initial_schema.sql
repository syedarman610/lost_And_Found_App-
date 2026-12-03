-- CampusFind Initial Schema, Triggers, Full-Text Search & Row-Level Security

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Enums
create type public.user_role as enum ('student', 'faculty', 'security');
create type public.post_type as enum ('lost', 'found');
create type public.item_status as enum ('active', 'returned', 'archived');
create type public.report_status as enum ('pending', 'reviewed', 'dismissed', 'archived');

-- Server-managed allowlist for Campus Security Staff accounts
create table if not exists public.security_staff_emails (
  email text primary key,
  added_at timestamptz not null default now()
);

alter table public.security_staff_emails enable row level security;
-- No client SELECT/INSERT/UPDATE/DELETE policies: managed strictly via SQL / service role.

-- Users table (private profile; email never exposed publicly)
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  role public.user_role not null default 'student',
  department_or_year text not null default '',
  fcm_tokens text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users enable row level security;

-- Helper function: checks whether caller holds the security staff role
create or replace function public.is_security_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = 'security'
  );
$$;

-- Public non-PII user projection (never includes email or tokens)
create or replace view public.user_profiles as
select
  id,
  display_name,
  role,
  department_or_year
from public.users;

grant select on public.user_profiles to authenticated;

-- Automatically provision public.users row when an auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_role public.user_role;
  v_name text;
begin
  v_email := lower(coalesce(new.email, ''));
  if exists (
    select 1 from public.security_staff_emails
    where lower(email) = v_email
  ) then
    v_role := 'security';
  elsif v_email like 'prof.%' or v_email like 'faculty.%' then
    v_role := 'faculty';
  else
    v_role := 'student';
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    initcap(replace(split_part(v_email, '@', 1), '.', ' '))
  );

  insert into public.users (id, email, display_name, role)
  values (new.id, v_email, v_name, v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Users RLS Policies
create policy "Users can view own profile or security can view"
  on public.users for select
  to authenticated
  using (auth.uid() = id or public.is_security_staff());

create policy "Users can update own profile without escalating to security"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (role <> 'security' or public.is_security_staff())
  );

-- Campus Locations (UET Departments & Zones)
create table if not exists public.campus_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  zone text not null,
  is_security_desk boolean not null default false,
  sort_order integer not null default 0
);

alter table public.campus_locations enable row level security;

create policy "Authenticated users can read campus locations"
  on public.campus_locations for select
  to authenticated
  using (true);

create policy "Only security staff can manage campus locations"
  on public.campus_locations for all
  to authenticated
  using (public.is_security_staff())
  with check (public.is_security_staff());

-- Lost & Found Items
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.users (id) on delete cascade,
  poster_name text not null,
  poster_role public.user_role not null,
  post_type public.post_type not null,
  status public.item_status not null default 'active',
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  category text not null,
  building text not null,
  location_detail text not null default 'General area',
  occurred_at timestamptz not null default now(),
  photo_urls text[] not null default '{}',
  verification_question text not null default '',
  held_by_security boolean not null default false,
  security_reference_code text not null default '',
  returned_to_user_id uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(category, '') || ' ' ||
      coalesce(building, '') || ' ' ||
      coalesce(location_detail, '')
    )
  ) stored
);

create index if not exists items_status_created_idx on public.items (status, created_at desc);
create index if not exists items_building_idx on public.items (building);
create index if not exists items_search_vector_idx on public.items using gin (search_vector);

alter table public.items enable row level security;

create policy "Authenticated users can browse active and returned items"
  on public.items for select
  to authenticated
  using (
    status <> 'archived'
    or poster_id = auth.uid()
    or public.is_security_staff()
  );

create policy "Authenticated users can create own item posts"
  on public.items for insert
  to authenticated
  with check (
    poster_id = auth.uid()
    and (held_by_security = false or public.is_security_staff())
  );

create policy "Owners and security staff can update items"
  on public.items for update
  to authenticated
  using (poster_id = auth.uid() or public.is_security_staff())
  with check (
    (poster_id = auth.uid() and (held_by_security = false or public.is_security_staff()))
    or public.is_security_staff()
  );

create policy "Owners and security staff can delete items"
  on public.items for delete
  to authenticated
  using (poster_id = auth.uid() or public.is_security_staff());

-- Private 1-on-1 Claim Conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  poster_id uuid not null references public.users (id) on delete cascade,
  claimant_id uuid not null references public.users (id) on delete cascade,
  verification_question text not null default '',
  verification_answer text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (item_id, claimant_id),
  check (poster_id <> claimant_id)
);

alter table public.conversations enable row level security;

create policy "Participants can view own conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() = poster_id or auth.uid() = claimant_id);

create policy "Claimant can start conversation for an active item"
  on public.conversations for insert
  to authenticated
  with check (
    auth.uid() = claimant_id
    and exists (
      select 1 from public.items i
      where i.id = item_id
        and i.poster_id = poster_id
        and i.status = 'active'
    )
  );

create policy "Participants can update conversation status"
  on public.conversations for update
  to authenticated
  using (auth.uid() = poster_id or auth.uid() = claimant_id)
  with check (auth.uid() = poster_id or auth.uid() = claimant_id);

-- Private Chat Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.users (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  attachment_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists messages_conv_created_idx on public.messages (conversation_id, created_at asc);

alter table public.messages enable row level security;

create policy "Participants can read conversation messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.poster_id = auth.uid() or c.claimant_id = auth.uid())
    )
  );

create policy "Participants can send messages in open conversations"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      join public.items i on i.id = c.item_id
      where c.id = conversation_id
        and c.status = 'open'
        and i.status = 'active'
        and (c.poster_id = auth.uid() or c.claimant_id = auth.uid())
    )
  );

-- Update conversation last_message_at automatically
create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists on_message_inserted on public.messages;
create trigger on_message_inserted
  after insert on public.messages
  for each row execute procedure public.touch_conversation_on_message();

-- Moderation Reports Queue
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  reporter_id uuid not null references public.users (id) on delete cascade,
  reporter_name text not null,
  reason text not null check (char_length(trim(reason)) between 2 and 200),
  notes text not null default '',
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Authenticated users can submit reports"
  on public.reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "Reporters and security staff can view reports"
  on public.reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_security_staff());

create policy "Only security staff can moderate reports"
  on public.reports for update
  to authenticated
  using (public.is_security_staff())
  with check (public.is_security_staff());
