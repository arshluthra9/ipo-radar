update public.ipo_gmp_sources
set enabled = false,
    notes = 'Paused because the page no longer exposes a live GMP table for automatic collection.'
where source_key = 'ipoguru';
