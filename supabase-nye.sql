-- Nova godina rezervacije — pokreni u Supabase SQL editoru

create table nye_reservations (
  id uuid default gen_random_uuid() primary key,
  venue text not null check (venue in ('ground_floor', 'white_lounge', 'after')),
  name text not null default '',
  phone text not null default '',
  num_people integer not null default 1,
  ticket_bought boolean not null default false,
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz default now()
);

create table nye_settings (
  key text primary key,
  value text not null default ''
);

-- Isto kao ostale tabele: aplikacija pristupa preko anon ključa,
-- a autorizaciju rešavaju API rute (rola u sesiji).
alter table nye_reservations disable row level security;
alter table nye_settings disable row level security;
