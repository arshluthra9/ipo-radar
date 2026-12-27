import { createClient } from '@supabase/supabase-js';
import GMPClientPage from './client';
export const revalidate = 180;
type GMPRecord = { id: string; ipo_id: string | null; gmp_value: number | null; source: string | null; source_url: string | null; recorded_at: string | null; source_recorded_at?: string | null; last_seen_at?: string | null; data_status: string | null; status?: string | null; company_name?: string; slug?: string | null; price_band?: string | null; issue_price?: string | number | null; listing_date?: string | null; ipo_type?: string | null; };
export default async function GMPPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <GMPClientPage initialRecords={[]} initialError="GMP data is temporarily unavailable." />;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.from('ipo_gmp')
    .select('id, ipo_id, gmp_value, source, source_url, recorded_at, source_recorded_at, last_seen_at, data_status')
    .gte('gmp_value', -10000).lte('gmp_value', 10000)
    .order('last_seen_at', { ascending: false }).limit(500);
  if (error) return <GMPClientPage initialRecords={[]} initialError="GMP records could not be loaded right now. Please try again shortly." />;
  const ids = Array.from(new Set((data || []).map((row) => row.ipo_id).filter((id): id is string => !!id)));
  let companies: { id: string; company_name: string; slug: string | null; price_band: string | null; issue_price: string | number | null; status: string | null; listing_date: string | null; ipo_type: string | null; }[] = [];
  if (ids.length) {
    const { data: ipoRows, error: ipoError } = await supabase.from('ipos')
      .select('id, company_name, slug, price_band, issue_price, status, listing_date, ipo_type')
      .in('id', ids).eq('is_duplicate', false);
    if (ipoError) return <GMPClientPage initialRecords={[]} initialError="GMP quotes loaded, but related IPO names could not be matched." />;
    companies = ipoRows || [];
  }
  const { data: currentIpos, error: currentIposError } = await supabase.from('ipos')
    .select('id, company_name, slug, price_band, issue_price, status, listing_date, open_date, close_date, ipo_type')
    .in('status', ['open', 'upcoming', 'closed']).eq('is_duplicate', false).neq('ipo_type', 'ncd')
    .or('open_date.not.is.null,close_date.not.is.null,listing_date.not.is.null');
  if (currentIposError) return <GMPClientPage initialRecords={[]} initialError="GMP quotes loaded, but current IPO coverage could not be checked." />;
  const byId = new Map(companies.map((ipo) => [ipo.id, ipo]));
  const quoteRecords = (data || []).map((row) => ({ ...row, ...(row.ipo_id && byId.has(row.ipo_id) ? byId.get(row.ipo_id) : {}) })) as GMPRecord[];
  const quotedIpoIds = new Set(quoteRecords.map((row) => row.ipo_id).filter(Boolean));
  const missingQuoteRecords = (currentIpos || []).filter((ipo) => !quotedIpoIds.has(ipo.id)).map((ipo) => ({
    ...ipo, id: `missing-${ipo.id}`, ipo_id: ipo.id, gmp_value: null, source: null, source_url: null, recorded_at: null, source_recorded_at: null, data_status: null,
  })) as GMPRecord[];
  const indiaToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const visibleMissing = missingQuoteRecords.filter((ipo) => !ipo.listing_date || ipo.listing_date > indiaToday);
  const initialRecords = [...quoteRecords.filter((ipo) => ipo.ipo_type?.toLowerCase() !== 'ncd'), ...visibleMissing];
  return <GMPClientPage initialRecords={initialRecords} />;
}
