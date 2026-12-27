import { createClient } from '@supabase/supabase-js';
import { notFound, redirect } from 'next/navigation';
import IPOClientPage, { type IPO } from './client';

export const revalidate = 300;

export default async function IPOPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) notFound();

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
  const { data, error } = await supabase
    .from('ipos')
    .select('*')
    .eq('market', 'India')
    .eq(isUuid ? 'id' : 'slug', slug)
    .maybeSingle();

  if (error || !data) notFound();
  let ipo = data as IPO;

  if (ipo.duplicate_of) {
    const { data: canonical, error: canonicalError } = await supabase
      .from('ipos')
      .select('*')
      .eq('id', ipo.duplicate_of)
      .eq('market', 'India')
      .maybeSingle();

    if (canonicalError || !canonical) notFound();
    ipo = canonical as IPO;
  }

  if (ipo.slug && ipo.slug !== slug) {
    redirect(`/ipo/${encodeURIComponent(ipo.slug)}`);
  }

  return <IPOClientPage key={ipo.id} initialIpo={ipo} />;
}
