'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  status: string | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  price_band: string | null;
  issue_size: number | null;
  data_status: string | null;
};

const categories = ['All IPOs', 'Upcoming', 'Ongoing', 'Closed', 'Listed'];

function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function recentClosedStart(today: string) {
  const [year, month, day] = today.split('-').map(Number);
  const cutoff = new Date(Date.UTC(year, month - 1, day));
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  return cutoff.toISOString().slice(0, 10);
}

function dateLabel(value: string | null) {
  if (!value) return 'Dates not available';
  return new Date(value + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function stage(ipo: IPO) {
  const today = indiaToday();
  if (ipo.status === 'listed') return 'Listed';
  if (ipo.status === 'open' || ipo.status === 'ongoing') return 'Ongoing';
  if (ipo.open_date && ipo.open_date > today) return 'Upcoming';
  if (ipo.status === 'closed') return 'Closed';
  return 'Status unavailable';
}

export default function NewsClientPage({ initialIpos, initialHasMore, initialError = '' }: { initialIpos: IPO[]; initialHasMore: boolean; initialError?: string }) {
  const [category, setCategory] = useState('All IPOs');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [ipos, setIpos] = useState<IPO[]>(initialIpos);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const loading = false;
  const error = initialError;

  const filtered = useMemo(() => ipos.filter((ipo) => {
    const currentStage = stage(ipo);
    const matchesCategory = category === 'All IPOs' || currentStage === category;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || ipo.company_name.toLowerCase().includes(term) || (ipo.symbol || '').toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }), [ipos, category, search]);

  useEffect(() => { setPage(0); }, [category, search]);
  const pageSize = 24;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);


  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError('');
    const today = indiaToday();
    const yearStart = `${today.slice(0, 4)}-01-01`;
    const recentClosed = recentClosedStart(today);
    try {
      const { data, error: queryError } = await supabase.from('ipos')
        .select('id, company_name, slug, symbol, status, open_date, close_date, listing_date, price_band, issue_size, data_status')
        .eq('market', 'India').eq('is_duplicate', false)
        .or(`and(status.eq.listed,listing_date.gte.${yearStart}),and(status.eq.closed,close_date.gte.${recentClosed}),status.in.(upcoming,open,ongoing),and(status.eq.unknown,open_date.gte.${today})`)
        .order('open_date', { ascending: false, nullsFirst: false })
        .range(ipos.length, ipos.length + 25);
      if (queryError) throw queryError;
      const nextPage = (data || []).slice(0, 25) as IPO[];
      setHasMore((data || []).length > 25);
      setIpos((current) => {
        const existing = new Set(current.map((ipo) => ipo.id));
        return [...current, ...nextPage.filter((ipo) => !existing.has(ipo.id))];
      });
    } catch {
      setLoadMoreError('More IPO records could not be loaded. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">Indian primary market</p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">IPO Activity & Insights</h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Explore Indian IPO records from our database. This page shows IPO activity, not a live newswire.
          </p>
        </header>

        <section className="mb-9 rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Editorial standard</p>
          <h2 className="mt-3 text-2xl font-bold">Facts first. Sources clearly labelled.</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#686b62]">
            IPO dates, issue details and financial information can be incomplete or unverified.
            We show source status where available and do not invent headlines, GMP figures or listing predictions.
          </p>
        </section>

        <div className="mb-6 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Database coverage</p>
            <h2 className="mt-2 text-2xl font-bold">Indian IPO activity</h2>
          </div>
          <label className="w-full md:max-w-xs">
            <span className="sr-only">Search IPOs</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company or symbol…" className="w-full border border-[#deded4] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
          </label>
        </div>

        <div className="mb-7 flex flex-wrap gap-2" aria-label="IPO stage filters">
          {categories.map((item) => (
            <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`border px-4 py-2 text-sm font-semibold transition ${category === item ? 'border-[#28734d] bg-[#28734d] text-white' : 'border-[#deded4] bg-white text-[#686b62] hover:border-[#16a34a]'}`}>
              {item}
            </button>
          ))}
        </div>

        <p className="mb-4 text-xs text-[#77796f]" aria-live="polite">
          {loading ? 'Loading IPO records…' : error || `Showing ${filtered.length} of ${ipos.length} loaded records`}
        </p>

        {loading ? (
          <div className="border-y border-[#deded4] py-16 text-center text-sm text-[#77796f]">Loading Indian IPO records…</div>
        ) : error ? (
          <div className="rounded-2xl border border-[#dce8df] bg-white p-10 text-center shadow-[0_6px_20px_rgba(30,75,44,0.04)] text-sm text-red-700">{error}</div>
        ) : filtered.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((ipo) => (
              <Link key={ipo.id} href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`} className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)] transition hover:border-[#16a34a]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">{ipo.company_name}</h3>
                    {ipo.symbol && <p className="mt-1 text-xs text-[#77796f]">{ipo.symbol}</p>}
                  </div>
                  <span className="shrink-0 border border-[#deded4] px-2 py-1 text-[10px] font-bold uppercase tracking-wide">{stage(ipo)}</span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#eeede5] pt-4 text-sm">
                  <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#999a91]">Issue period</p><p className="mt-1">{dateLabel(ipo.open_date)}{ipo.close_date ? ` – ${dateLabel(ipo.close_date)}` : ''}</p></div>
                  <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#999a91]">Price band</p><p className="mt-1">{ipo.price_band || 'Not available'}</p></div>
                </div>
                {ipo.data_status === 'unverified' && <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-[#a16b36]">Source data unverified</p>}
                <p className="mt-5 text-xs font-semibold text-[#28734d]">View IPO details ↗</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-[#c9c9bd] bg-white p-12 text-center">
            <p className="font-bold">No matching IPO records found.</p>
            <p className="mt-2 text-sm text-[#686b62]">Try another stage or search term.</p>
          </div>
        )}

        {filtered.length > pageSize && (
          <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label="IPO activity pages">
            <p className="text-xs text-[#77796f]">Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} of {filtered.length}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={page === 0} className="border border-[#deded4] bg-white px-4 py-2 text-sm font-semibold text-[#686b62] transition hover:border-[#28734d] disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <span className="px-2 text-xs font-semibold text-[#686b62]">Page {page + 1} of {totalPages}</span>
              <button type="button" onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))} disabled={page >= totalPages - 1} className="border border-[#deded4] bg-white px-4 py-2 text-sm font-semibold text-[#686b62] transition hover:border-[#28734d] disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </nav>
        )}

        {hasMore && (
          <div className="mt-8 flex flex-col items-center gap-3">
            {loadMoreError && <p role="alert" className="text-sm text-red-700">{loadMoreError}</p>}
            <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="rounded-full bg-[#28734d] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#205b3d] disabled:opacity-50">
              {loadingMore ? 'Loading more IPOs…' : 'Load more IPOs'}
            </button>
          </div>
        )}

        <section className="mt-12 border-t border-[#deded4] pt-8">
          <h2 className="text-xl font-bold">About the data</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#686b62]">
            This page is a database-backed IPO activity view, not a real-time news service.
            Dates and figures should be checked against exchange and regulator filings before making decisions.
          </p>
        </section>
      </div>
    </main>
  );
}
