insert into public.ipo_gmp_sources
  (source_key, source_name, source_url, source_type, enabled, collection_method, notes)
values
  ('ipowiz', 'IPOwiz', 'https://www.ipowiz.in/ipo-grey-market-premium-live-ipo-gmp',
   'website', true, 'html',
   'Additional HTML source for cross-checking live IPO GMP.')
on conflict (source_key) do update
set source_name = excluded.source_name,
    source_url = excluded.source_url,
    source_type = excluded.source_type,
    collection_method = excluded.collection_method,
    notes = excluded.notes;
