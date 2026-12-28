'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function stageLabel(stage: string | null) {
  const labels: Record<string, string> = {
    drhp_filed: 'DRHP filed',
    announced: 'Announced',
    sebi_observations: 'Under review',
    rhp_filed: 'RHP filed',
  };
  if (!stage) return 'Stage under review';
  return labels[stage] || stage.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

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

function currentYearStart() {
  return `${indiaToday().slice(0, 4)}-01-01`;
}

function recentClosedStart() {
  const [year, month, day] = indiaToday().split('-').map(Number);
  const cutoff = new Date(Date.UTC(year, month - 1, day));
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  return cutoff.toISOString().slice(0, 10);
}

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  market: string | null;
  ipo_type: string | null;
  status: string | null;
  source_stage: string | null;
  open_date: string | null;
  close_date: string | null;
  price_band: string | null;
  issue_size: number | null;
  data_status: string | null;
};

export default function ExplorerClientPage({ initialIpos, initialHasMore, initialError = '' }: { initialIpos: IPO[]; initialHasMore: boolean; initialError?: string }) {
  const [ipos, setIpos] = useState<IPO[]>(initialIpos);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Current & upcoming');
  const today = indiaToday();
  const currentCount = ipos.filter((ipo) => ['open', 'ongoing'].includes((ipo.status || '').toLowerCase())).length;
  const upcomingCount = ipos.filter((ipo) => !!ipo.open_date && ipo.open_date > today && ipo.status !== 'listed').length;
  const pipelineCount = ipos.filter((ipo) => (ipo.status || '').toLowerCase() === 'upcoming' && !ipo.open_date).length;
  const loading = false;


  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError('');
    const today = indiaToday();
    const yearStart = `${today.slice(0, 4)}-01-01`;
    const recentClosed = recentClosedStart();
    try {
    const { data, error } = await supabase.from('ipos')
      .select('id, company_name, slug, symbol, market, ipo_type, status, source_stage, open_date, close_date, price_band, issue_size, data_status')
      .eq('market', 'India').eq('is_duplicate', false)
      .or(`and(status.eq.listed,listing_date.gte.${yearStart}),and(status.eq.closed,close_date.gte.${recentClosed}),status.in.(upcoming,open,ongoing),and(status.eq.unknown,open_date.gte.${today})`)
      .order('created_at', { ascending: false })
      .range(ipos.length, ipos.length + 25);
    if (error) setLoadMoreError('More IPOs could not be loaded. Please try again.');
    else {
      setHasMore((data || []).length > 25);
      const nextPage = (data || []).slice(0, 25) as IPO[];
      if (nextPage.length) setIpos((current) => {
        const existing = new Set(current.map((ipo) => ipo.id));
        return [...current, ...nextPage.filter((ipo) => !existing.has(ipo.id))];
      });
    }
    } catch {
      setLoadMoreError('More IPOs could not be loaded. Please try again.');
    } finally { setLoadingMore(false); }
  }
  const error = initialError;

  const filteredIPOs = useMemo(() => {
    const today = indiaToday();
    return ipos.filter((ipo) => {
      const term = search.toLowerCase().trim();

      const matchesSearch =
        !term ||
        ipo.company_name.toLowerCase().includes(term) ||
        (ipo.symbol || '').toLowerCase().includes(term) ||
        (ipo.ipo_type || '').toLowerCase().includes(term);

      const status = (ipo.status || '').toLowerCase();
      const isUpcoming = !!ipo.open_date && ipo.open_date > today && status !== 'listed';
      const isPipeline = status === 'upcoming' && !ipo.open_date;
      const isOngoing = status === 'open' || status === 'ongoing';

      const matchesCategory =
        category === 'Current & upcoming' ||
        (category === 'Upcoming' && isUpcoming) ||
        (category === 'Pipeline' && isPipeline) ||
        (category === 'Ongoing' && isOngoing) ||
        (category === 'Closed' && status === 'closed') ||
        (category === 'Listed' && status === 'listed');

      return matchesSearch && matchesCategory;
    });
  }, [ipos, search, category]);

  return (
    <main className="min-h-screen radar-interior radar-explorer bg-[#f5f5ef] text-[#17271f]">
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          Research desk / Discovery
        </p>

        <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">
              IPO Explorer<span className="text-[#28734d]">.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              One clear view of India’s IPO pipeline. Find live issues, see what is coming next and follow companies still moving through the filing process.
            </p>
          </div>

          <div className="rounded-2xl border border-[#deded4] bg-white/80 px-5 py-4 shadow-sm sm:min-w-56">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">India IPO directory</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{loading ? '—' : ipos.length}</p>
            <p className="mt-1 text-xs text-[#77796f]">Loaded companies · use Load more for the rest</p>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Open now', value: currentCount, note: 'Applications are underway' },
            { label: 'Upcoming', value: upcomingCount, note: 'Opening dates announced' },
            { label: 'Filing pipeline', value: pipelineCount, note: 'Dates not announced yet' },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-[#deded4] bg-white/80 p-5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#77796f]">{item.label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{item.value}</p>
              <p className="mt-1 text-xs text-[#77796f]">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-[#d8d8cc] bg-[#eeede6] px-5 py-4 text-sm leading-6 text-[#686b62]">
          IPO RADAR currently focuses on upcoming, active and current-year IPOs. Early-stage pipeline records show their filing stage; issue dates may be announced later. Broader historical coverage will be added in a future website update.
        </div>

        <div className="mt-8 border-y border-[#deded4] py-8">
          <label
            htmlFor="company-search"
            className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]"
          >
            Search companies
          </label>

          <div className="relative mt-3">
            <input
              id="company-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company name, symbol or IPO type..."
              className="w-full border border-[#d5d5ca] bg-transparent px-5 py-4 pr-16 text-sm outline-none transition focus:border-[#28734d]"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#28734d] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="mt-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                Listing stage
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Current & upcoming', 'Upcoming', 'Pipeline', 'Ongoing', 'Closed', 'Listed'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                    className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                      category === item
                        ? 'border-[#20251f] bg-[#20251f] text-white'
                        : 'border-[#d5d5ca] hover:border-[#20251f]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
                {(search || category !== 'Current & upcoming') && (
                  <button type="button" onClick={() => { setSearch(''); setCategory('Current & upcoming'); }} className="px-4 py-3 text-xs font-bold text-[#28734d] underline">
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">
                Company database
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Find an IPO
              </h2>
            </div>

            <span className="text-xs text-[#77796f]">
              {loading
                ? 'Loading records...'
                : `${filteredIPOs.length} matching loaded companies`}
            </span>
          </div>

          <div className="mt-7 border-y border-[#d8d8cc]">
            <div className="hidden grid-cols-6 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f] md:grid">
              <span>Company</span>
              <span>Market</span>
              <span>IPO type</span>
              <span>Price band</span>
              <span>Issue size</span>
              <span>Stage / source</span>
            </div>

            {loading ? (
              <div className="flex min-h-64 items-center justify-center border-t border-[#d8d8cc] text-sm text-[#77796f]">
                Loading IPO records from database...
              </div>
            ) : error ? (
              <div className="flex min-h-64 flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
                <h3 className="text-xl font-semibold">
                  Could not load IPO records.
                </h3>
                <p className="mt-3 max-w-xl text-sm text-red-700">
                  {error}
                </p>
              </div>
            ) : filteredIPOs.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
                <span className="text-3xl text-[#28734d]">⌕</span>
                <h3 className="mt-4 text-xl font-semibold">
                  No matching IPOs found.
                </h3>
                <p className="mt-3 text-sm text-[#77796f]">
                  Try changing your search or filters.
                </p>
                <p className="mt-2 max-w-xl text-sm text-[#77796f]">
                  Looking for an older IPO? Broader historical coverage is planned for a future website update.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCategory('Current & upcoming');
                  }}
                  className="mt-5 text-xs font-bold text-[#28734d] hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredIPOs.map((ipo) => (
                <Link
                  key={ipo.id}
                  href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`}
                  className="grid min-w-0 grid-cols-2 gap-3 border-t border-[#d8d8cc] px-3 py-5 transition hover:bg-[#eeeee6] sm:px-4 md:grid-cols-6 md:gap-4 md:px-0"
                >
                  <div className="col-span-2 md:col-span-1">
                    <p className="font-semibold">{ipo.company_name}</p>
                    {ipo.symbol && (
                      <p className="mt-1 text-xs text-[#77796f]">
                        {ipo.symbol}
                      </p>
                    )}
                  </div>

                  <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Market</span>
                    {ipo.market || 'India'}
                  </span>

                  <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Type</span>
                    {ipo.ipo_type || 'Not specified'}
                  </span>

                  <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Price</span>{ipo.price_band || '—'}</span>
                  <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Issue size</span>{ipo.issue_size != null ? `₹${Number(ipo.issue_size).toLocaleString('en-IN')} Cr` : '—'}</span>

                  <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Stage</span>
                    {ipo.status === 'listed' ? 'Listed' : ipo.status === 'open' || ipo.status === 'ongoing' ? 'Ongoing' : ipo.status === 'upcoming' ? (ipo.open_date && ipo.open_date > indiaToday() ? 'Upcoming' : stageLabel(ipo.source_stage)) : ipo.open_date && ipo.open_date > indiaToday() ? 'Upcoming' : ipo.status === 'closed' ? 'Closed' : ipo.status === 'unknown' ? stageLabel(ipo.source_stage) : 'Status unavailable'}
                    {ipo.data_status === 'unverified' && <span className="mt-1 block text-[9px] font-semibold uppercase tracking-wide text-[#a16b36]">Unverified source</span>}
                  </span>
                </Link>
              ))
            )}
          </div>
        </section>

          {!error && hasMore && (
            <div className="flex flex-col items-center gap-3 border-b border-[#d8d8cc] px-4 py-8">
              {loadMoreError && <p role="alert" className="text-sm text-red-700">{loadMoreError}</p>}
              <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="rounded-full bg-[#28734d] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#205b3d] disabled:cursor-wait disabled:opacity-60">
                {loadingMore ? 'Loading more IPOs…' : 'Load more companies'}
              </button>
              <p className="text-xs text-[#77796f]">Showing {ipos.length} companies</p>
            </div>
          )}

        <div className="mt-14 grid gap-6 border-t border-[#deded4] pt-8 sm:grid-cols-3">
          {[
            ['Company profiles', 'Understand the business behind every IPO.'],
            ['Industry discovery', 'Explore offerings across different sectors.'],
            ['Market comparison', 'Compare Indian companies across sectors.'],
          ].map(([title, description]) => (
            <div key={title}>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#77796f]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
