import { createClient } from '@supabase/supabase-js';
import HomeClient from './home-client';
export const revalidate = 300;
type HomeIPO = { id: string; company_name: string; slug: string | null; symbol: string | null; status: string | null; open_date: string | null; close_date: string | null; listing_date: string | null; price_band: string | null; issue_size: number | null; data_status: string | null; };
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export default async function HomePage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <HomeClient initialIpos={[]} initialTotal={0} initialError="IPO records are temporarily unavailable." />;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const today = indiaToday();
  const { data, error, count } = await supabase.from('ipos')
    .select('id, company_name, slug, symbol, status, open_date, close_date, listing_date, price_band, issue_size, data_status', { count: 'exact' })
    .eq('market', 'India').eq('is_duplicate', false)
    .gte('open_date', today).in('status', ['upcoming', 'unknown'])
    .order('open_date', { ascending: true, nullsFirst: false }).limit(5);
  return <HomeClient initialIpos={(data || []) as HomeIPO[]} initialTotal={count || 0} initialError={error ? 'IPO records are temporarily unavailable.' : ''} />;
}
