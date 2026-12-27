import { createClient } from '@supabase/supabase-js';
import ExplorerClientPage from './client';
export const revalidate = 300;
type IPO = { id: string; company_name: string; slug: string | null; symbol: string | null; market: string | null; ipo_type: string | null; status: string | null; source_stage: string | null; open_date: string | null; close_date: string | null; price_band: string | null; issue_size: number | null; data_status: string | null; };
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
export default async function ExplorerPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <ExplorerClientPage initialIpos={[]} initialError="IPO records are temporarily unavailable." />;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const today = indiaToday(); const yearStart = `${today.slice(0, 4)}-01-01`; const recentClosed = recentClosedStart(today);
  const allRows: IPO[] = []; let offset = 0; let loadError = false;
  while (true) {
    const { data, error } = await supabase.from('ipos')
      .select('id, company_name, slug, symbol, market, ipo_type, status, source_stage, open_date, close_date, price_band, issue_size, data_status')
      .eq('market', 'India').eq('is_duplicate', false)
      .or(`and(status.eq.listed,listing_date.gte.${yearStart}),and(status.eq.closed,close_date.gte.${recentClosed}),status.in.(upcoming,open,ongoing),and(status.eq.unknown,open_date.gte.${today})`)
      .order('created_at', { ascending: false }).range(offset, offset + 999);
    if (error) { loadError = true; break; }
    const batch = (data || []) as IPO[]; allRows.push(...batch);
    if (batch.length < 1000) break; offset += 1000;
  }
  return <ExplorerClientPage initialIpos={loadError ? [] : allRows} initialError={loadError ? 'IPO records could not be loaded right now. Please try again shortly.' : ''} />;
}
