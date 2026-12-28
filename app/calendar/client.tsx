'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { logError } from '@/lib/logger';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  market: string | null;
  status: string | null;
  price_band: string | null;
  issue_size: number | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  data_status: string | null;
};

const PAGE_SIZE = 25;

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

function displayDate(value: string | null) {
  if (!value) return '—';
  return new Date(value + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function displayStatus(ipo: IPO) {
  const today = indiaToday();
  if (ipo.status === 'listed') return 'Listed';
  if (ipo.status === 'open' || ipo.status === 'ongoing') return 'Ongoing';
  if (ipo.open_date && ipo.open_date > today) return 'Upcoming';
  if (ipo.status === 'closed') return 'Closed';
  return 'Status unavailable';
}

export default function CalendarClientPage({ initialIpos, initialTotal, initialError = '' }: { initialIpos: IPO[]; initialTotal: number; initialError?: string }) {
  const [status, setStatus] = useState('Current & upcoming');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ipos, setIpos] = useState<IPO[]>(initialIpos);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [exporting, setExporting] = useState(false);
  const initialLoad = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadIPOs = useCallback(async () => {
    setLoading(true);
    setError('');

    let query = supabase
      .from('ipos')
      .select(
        'id, company_name, slug, symbol, market, status, price_band, issue_size, open_date, close_date, listing_date, data_status',
        { count: 'exact' }
      )
      .order('open_date', { ascending: false, nullsFirst: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    query = query.eq('market', 'India').eq('is_duplicate', false);

    if (status === 'Upcoming') {
      query = query.gte('open_date', indiaToday()).in('status', ['upcoming', 'unknown']);
    } else if (status === 'Ongoing') {
      query = query.in('status', ['open', 'ongoing']);
    } else if (status === 'Listed') {
      query = query.eq('status', 'listed').gte('listing_date', currentYearStart());
    } else if (status === 'Closed') {
      query = query.eq('status', 'closed').gte('close_date', recentClosedStart());
    } else {
      query = query.or(`and(status.eq.listed,listing_date.gte.${currentYearStart()}),and(status.eq.closed,close_date.gte.${recentClosedStart()}),and(status.eq.upcoming,open_date.gte.${indiaToday()}),status.in.(open,ongoing),and(status.eq.unknown,open_date.gte.${indiaToday()})`);
    }

    const term = debouncedSearch.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (term) query = query.or(`company_name.ilike.%${term}%,symbol.ilike.%${term}%`);

    const { data, error: queryError, count } = await query;
    if (queryError) {
      logError('calendar.load', queryError, { page, status });
      setError(queryError.message);
      setIpos([]);
      setTotal(0);
    } else {
      setIpos((data || []) as IPO[]);
      setTotal(count || 0);
    }
    setLoading(false);
  }, [status, debouncedSearch, page]);

  useEffect(() => {
    if (initialLoad.current) { initialLoad.current = false; if (!initialError) return; }
    loadIPOs();
  }, [loadIPOs, initialError]);

  async function exportCalendar() {
    setExporting(true);
    setError('');
    try {
      const rows: {
        company_name: string;
        symbol: string | null;
        status: string | null;
        price_band: string | null;
        issue_size: number | null;
        open_date: string | null;
        close_date: string | null;
        listing_date: string | null;
        data_status: string | null;
        source_name: string | null;
        source_url: string | null;
      }[] = [];
      for (let from = 0; ; from += 1000) {
        let query = supabase
          .from('ipos')
          .select('company_name, symbol, status, price_band, issue_size, open_date, close_date, listing_date, data_status, source_name, source_url')
          .eq('market', 'India')
          .eq('is_duplicate', false)
          .order('open_date', { ascending: false, nullsFirst: false })
          .range(from, from + 999);
        if (status === 'Upcoming') {
          query = query.gte('open_date', indiaToday()).in('status', ['upcoming', 'unknown']);
        } else if (status === 'Ongoing') {
          query = query.in('status', ['open', 'ongoing']);
        } else if (status === 'Closed') {
          query = query.eq('status', 'closed').gte('close_date', recentClosedStart());
        } else if (status === 'Listed') {
          query = query.eq('status', 'listed').gte('listing_date', currentYearStart());
        } else {
          query = query.or(`and(status.eq.listed,listing_date.gte.${currentYearStart()}),and(status.eq.closed,close_date.gte.${recentClosedStart()}),and(status.eq.upcoming,open_date.gte.${indiaToday()}),status.in.(open,ongoing),and(status.eq.unknown,open_date.gte.${indiaToday()})`);
        }
        const term = search.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (term) query = query.or(`company_name.ilike.%${term}%,symbol.ilike.%${term}%`);
        const { data, error: exportError } = await query;
        if (exportError) throw exportError;
        rows.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      const csvCell = (value: unknown) => {
        const raw = String(value ?? '');
        const safe = /^[=+@-]/.test(raw) ? `'${raw}` : raw;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const headers = ['Company', 'Symbol', 'Status', 'Price band', 'Issue size (₹ crore)', 'Open date', 'Close date', 'Listing date', 'Data status', 'Source', 'Source URL'];
      const lines = rows.map((row) => [
        row.company_name, row.symbol, row.status, row.price_band, row.issue_size,
        row.open_date, row.close_date, row.listing_date, row.data_status, row.source_name, row.source_url,
      ].map(csvCell).join(','));
      const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...lines].join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ipo-radar-calendar-${indiaToday()}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      logError('calendar.export', error, { status });
      setError('Could not export the IPO calendar. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  function changeFilter(fn: () => void) {
    fn();
    setPage(0);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main className="min-h-screen radar-interior radar-calendar bg-[#f5f5ef] text-[#17271f]">
      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          <span>IPO RADAR</span><span className="text-[#aaa99e]">/</span><span>Market calendar</span>
        </div>

        <div className="mt-7 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">IPO Calendar<span className="text-[#28734d]">.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Browse IPOs from the connected company database. Dates and issue details are shown only where available in the source record.
            </p>
          </div>
          <div className="border-l-2 border-[#28734d] pl-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Database results</p>
            <p className="mt-2 text-2xl font-semibold">{loading ? 'Loading…' : total.toLocaleString('en-IN') + ' IPOs'}</p>
          </div>
        </div>

        <div className="mt-10 border border-[#d8d8cc] bg-[#eeede6] px-5 py-4 text-sm leading-6 text-[#686b62]">
          This calendar focuses on upcoming, active and current-year IPOs. Broader historical IPO coverage is planned for a future website update.
        </div>

        <div className="mt-8 border-y border-[#deded4] py-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">IPO status</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Current & upcoming', 'Upcoming', 'Ongoing', 'Closed', 'Listed'].map(item => (
                  <button key={item} onClick={() => changeFilter(() => setStatus(item))} className={`border px-4 py-3 text-xs font-semibold ${status === item ? 'border-[#20251f] bg-[#20251f] text-white' : 'border-[#d2d2c7] text-[#686b62] hover:border-[#20251f]'}`}>{item}</button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => void exportCalendar()} disabled={exporting || loading} className="border border-[#28734d] px-5 py-3 text-xs font-bold text-[#28734d] hover:bg-[#e8eee7] disabled:opacity-50">
              {exporting ? 'Preparing CSV…' : 'Export filtered IPOs'}
            </button>
          </div>
          <div className="mt-7">
            <label htmlFor="calendar-search" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Search companies</label>
            <input id="calendar-search" type="search" value={search} onChange={e => changeFilter(() => setSearch(e.target.value))} placeholder="Company name or symbol…" className="mt-3 w-full border border-[#d5d5ca] bg-transparent px-5 py-4 text-sm outline-none focus:border-[#28734d]" />
          </div>
        </div>

        <div className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Indian market</p>
              <h2 className="mt-2 text-2xl font-semibold">{status === 'Current & upcoming' ? 'Current & upcoming IPO activity' : status + ' IPOs'}</h2>
            </div>
            <span className="text-xs text-[#77796f]">{loading ? 'Loading records…' : `Showing ${ipos.length ? page * PAGE_SIZE + 1 : 0}–${page * PAGE_SIZE + ipos.length} of ${total.toLocaleString('en-IN')}`}</span>
          </div>

          <div className="mt-7 border-y border-[#d8d8cc]">
            <div className="hidden grid-cols-5 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f] md:grid">
              <span>Company</span><span>Issue period</span><span>Price band</span><span>Issue size</span><span>Status</span>
            </div>
            {loading ? (
              <div className="space-y-4 border-t border-[#d8d8cc] py-5" aria-label="Loading IPO calendar">
                {Array.from({ length: 5 }).map((_, index) => <div key={index} className="grid grid-cols-5 gap-4"><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /></div>)}
              </div>
            ) : error ? (
              <div className="min-h-48 border-t border-[#d8d8cc] px-5 py-10 text-center"><h3 className="text-lg font-semibold">Could not load IPO calendar.</h3><p className="mt-2 text-sm text-red-700">{error}</p></div>
            ) : ipos.length === 0 ? (
              <div className="min-h-48 border-t border-[#d8d8cc] px-5 py-10 text-center"><h3 className="text-lg font-semibold">No matching IPOs found.</h3><p className="mt-2 text-sm text-[#77796f]">Try another status or search term.</p><p className="mt-2 text-sm text-[#77796f]">Looking for an older IPO? Broader historical coverage is planned for a future website update.</p></div>
            ) : ipos.map(ipo => (
              <Link key={ipo.id} href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`} className="grid min-w-0 grid-cols-2 gap-3 border-t border-[#d8d8cc] px-3 py-5 transition hover:bg-[#eeeee6] sm:px-4 md:grid-cols-5 md:gap-4 md:px-0">
                <div className="col-span-2 md:col-span-1"><p className="font-semibold">{ipo.company_name}</p>{ipo.symbol && <p className="mt-1 text-xs text-[#77796f]">{ipo.symbol}</p>}</div>
                <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Dates</span>{displayDate(ipo.open_date)} – {displayDate(ipo.close_date)}</span>
                <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Price band</span>{ipo.price_band || '—'}</span>
                <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Issue size</span>{ipo.issue_size != null ? Number(ipo.issue_size).toLocaleString('en-IN') : '—'}</span>
                <span className="text-sm"><span className="mr-2 text-[10px] font-bold uppercase text-[#77796f] md:hidden">Status</span>{displayStatus(ipo)}{ipo.data_status === 'unverified' && <span className="mt-1 block text-[10px] uppercase tracking-wide text-[#a16b36]">Unverified source data</span>}</span>
              </Link>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-xs text-[#77796f]">Page {page + 1} of {totalPages} · 25 records per page</p>
            <div className="flex gap-2">
              <button disabled={page === 0 || loading} onClick={() => setPage(p => Math.max(0, p - 1))} className="border border-[#d2d2c7] px-4 py-2 text-sm disabled:opacity-40">Previous</button>
              <button disabled={page + 1 >= totalPages || loading} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} className="border border-[#d2d2c7] px-4 py-2 text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
