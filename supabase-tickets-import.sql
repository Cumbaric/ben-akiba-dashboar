-- Uvoz sa tickets.rs — pokreni u Supabase SQL editoru (jednom)

alter table reservations add column if not exists ticket_trn_id text;

-- Ista tickets.rs porudžbina ne može dvaput u isti događaj
create unique index if not exists reservations_event_trn_uniq
  on reservations (event_id, ticket_trn_id)
  where ticket_trn_id is not null;
