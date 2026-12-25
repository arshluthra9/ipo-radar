-- Enable IPO4U for automatic GMP collection now that its page exposes a server-rendered GMP table.
update public.ipo_gmp_sources
set collection_method = 'html',
    enabled = true,
    notes = 'Automatic HTML collection enabled after validating the server-rendered GMP table and visible per-entry update timestamps.',
    updated_at = now()
where source_url = 'https://www.ipo4u.in/ipo-grey-market';
