import { createClient } from '@supabase/supabase-js';
import CalendarClientPage from './client';
export const revalidate = 300;
type IPO = { id: string; company_name: string; slug: string | null; symbol: string | null; market: string | null; status: string | null; price_band: string | null; issue_size: number | null; open_date: string | null; close_date: string | null; listing_date: string | null; data_status: string | null; };
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function recentClosedStart(today: string) {
  const [year, month, day] = today.split('-').map(Number);
  const cutoff = new Date(Date.UTC(year, month - 1, day)); cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  return cutoff.toISOString().slice(0, 10);
}
export default async function CalendarPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <CalendarClientPage initialIpos={[]} initialHasMore={false} initialError="IPO records are temporarily unavailable." />;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const today = indiaToday(); const yearStart = `${today.slice(0, 4)}-01-01`; const recentClosed = recentClosedStart(today);
  const { data, error } = await supabase.from('ipos')
    .select('id, company_name, slug, symbol, market, status, price_band, issue_size, open_date, close_date, listing_date, data_status')
    .eq('market', 'India').eq('is_duplicate', false)
    .or(`and(status.eq.listed,listing_date.gte.${yearStart}),and(status.eq.closed,close_date.gte.${recentClosed}),and(status.eq.upcoming,open_date.gte.${today}),status.in.(open,ongoing),and(status.eq.unknown,open_date.gte.${today})`)
    .order('open_date', { ascending: false, nullsFirst: false }).range(0, 25);
  return <CalendarClientPage initialIpos={(data || []).slice(0, 25) as IPO[]} initialHasMore={(data || []).length > 25} initialError={error ? 'Could not load IPO calendar. Please try again.' : ''} />;
}
