-- Keep unchanged GMP quotes fresh without writing duplicate history rows.
-- This migration is safe to run against a database where the column/indexes
-- have already been created manually.
alter table public.ipo_gmp
  add column if not exists last_seen_at timestamptz;

update public.ipo_gmp
set last_seen_at = recorded_at
where last_seen_at is null;

alter table public.ipo_gmp
  alter column last_seen_at set default now();

-- Supports the collector's latest observation lookup per IPO/source.
create index if not exists idx_ipo_gmp_source_recent
  on public.ipo_gmp (ipo_id, source, recorded_at desc);

-- Supports the public tracker query ordered by last-seen time.
create index if not exists idx_ipo_gmp_last_seen
  on public.ipo_gmp (last_seen_at desc);

-- Supports canonical IPO filtering and duplicate lookups.
create index if not exists idx_ipos_duplicate_of
  on public.ipos (duplicate_of);
