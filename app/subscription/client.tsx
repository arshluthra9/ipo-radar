'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

type SubscriptionRow = {
  id: string;
  ipo_id: string | null;
  category: string;
  subscription_times: number | null;
  recorded_at: string | null;
  source_as_of: string | null;
  source_name: string | null;
  source_url: string | null;
  data_status: string | null;
  basis: string | null;
  is_final: boolean | null;
  company_name?: string;
  slug?: string | null;
  symbol?: string | null;
};

const PAGE_SIZE = 25;
const HISTORY_PAGE_SIZE = 100;

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
}

export default function SubscriptionClientPage({ initialRecords, initialDuplicateCopies, initialOffset, initialHasMore, initialError = '' }: { initialRecords: SubscriptionRow[]; initialDuplicateCopies: number; initialOffset: number; initialHasMore: boolean; initialError?: string }) {
  const [records, setRecords] = useState<SubscriptionRow[]>(initialRecords);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [historyOffset, setHistoryOffset] = useState(initialOffset);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const error = initialError;
  const [loadWarning, setLoadWarning] = useState('');
  const [duplicateCopies, setDuplicateCopies] = useState(initialDuplicateCopies);





  async function loadMoreSubscriptions() {
    if (loading || !hasMore) return;
    setLoading(true);
    setLoadWarning('');
    try {
      const { data, error: queryError } = await supabase
        .from('ipo_subscriptions')
        .select('id, ipo_id, category, subscription_times, recorded_at, source_as_of, source_name, source_url, data_status, basis, is_final')
        .order('source_as_of', { ascending: false, nullsFirst: false })
        .range(historyOffset, historyOffset + HISTORY_PAGE_SIZE);
      if (queryError) throw queryError;
      const nextRows = (data || []).slice(0, HISTORY_PAGE_SIZE);
      const ids = Array.from(new Set(nextRows.map((row) => row.ipo_id).filter((id): id is string => !!id)));
      const companies: { id: string; company_name: string; slug: string | null; symbol: string | null }[] = [];
      if (ids.length) {
        const { data: ipoRows, error: ipoError } = await supabase
          .from('ipos')
          .select('id, company_name, slug, symbol')
          .in('id', ids)
          .eq('is_duplicate', false);
        if (ipoError) throw ipoError;
        companies.push(...(ipoRows || []));
      }
      const byId = new Map(companies.map((ipo) => [ipo.id, ipo]));
      const joinedRows = nextRows.map((row) => ({
        ...row,
        ...(row.ipo_id && byId.has(row.ipo_id) ? byId.get(row.ipo_id) : {}),
      })) as SubscriptionRow[];
      const combined = [...records, ...joinedRows];
      const uniqueRows = new Map<string, SubscriptionRow>();
      for (const row of combined) {
        const snapshotKey = [row.ipo_id || '', row.category, row.source_as_of || row.recorded_at || '', row.subscription_times ?? 'null', row.basis || '', row.is_final === null ? 'unknown' : String(row.is_final)].join('|');
        const existing = uniqueRows.get(snapshotKey);
        const preferredSource = (row.source_name || '').includes('NSE/BSE subscription mirror');
        if (!existing || preferredSource) uniqueRows.set(snapshotKey, row);
      }
      const deduplicatedRows = Array.from(uniqueRows.values());
      setRecords(deduplicatedRows);
      setDuplicateCopies((current) => current + combined.length - deduplicatedRows.length);
      setHistoryOffset((current) => current + nextRows.length);
      setHasMore((data || []).length > HISTORY_PAGE_SIZE);
    } catch {
      setLoadWarning('Older subscription snapshots could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((row) => {
      const matchesCategory = categoryFilter === 'All' || row.category === categoryFilter;
      const matchesSearch = !term ||
        (row.company_name || '').toLowerCase().includes(term) ||
        (row.symbol || '').toLowerCase().includes(term) ||
        row.category.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [records, search, categoryFilter]);

  useEffect(() => { setPage(0); }, [search, categoryFilter]);

  const latestSourceAsOf = useMemo(() => records.reduce<string | null>((latest, row) => {
    const candidate = row.source_as_of || row.recorded_at;
    if (!candidate) return latest;
    if (!latest || new Date(candidate).getTime() > new Date(latest).getTime()) return candidate;
    return latest;
  }, null), [records]);
  const latestTimestamp = latestSourceAsOf ? new Date(latestSourceAsOf).getTime() : NaN;
  const sourceIsStale = Number.isFinite(latestTimestamp) && Date.now() - latestTimestamp > 48 * 60 * 60 * 1000;

  function exportFilteredSubscriptions() {
    const csvCell = (value: unknown) => {
      const raw = String(value ?? '');
      const safe = /^[=+@-]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const headers = ['IPO', 'Symbol', 'Category', 'Subscribed (x)', 'Source as of', 'Basis', 'Snapshot', 'Data status', 'Source', 'Source URL'];
    const lines = filtered.map((row) => [
      row.company_name || 'Unmatched IPO',
      row.symbol,
      row.category,
      row.subscription_times,
      row.source_as_of || row.recorded_at,
      row.basis,
      row.is_final === true ? 'Final' : row.is_final === false ? 'Interim' : 'Unknown',
      row.data_status,
      row.source_name,
      row.source_url,
    ].map(csvCell).join(','));
    const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...lines].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ipo-radar-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">Primary market activity</p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">IPO Subscription</h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Review category-wise demand snapshots for Indian IPOs, with source timestamps and data-quality labels.
          </p>
        </header>

        <section className="mb-8 border border-[#deded4] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Database-backed subscription data</p>
              <h2 className="mt-2 text-2xl font-bold">Investor category demand</h2>
              <p className="mt-2 text-sm text-[#686b62]">Multiples are expressed in times subscribed, not percentages.</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{loading ? '—' : records.length.toLocaleString('en-IN')}</p>
              <p className="text-xs text-[#77796f]">Unique category snapshots</p>
              <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-[#77796f]">Latest source update</p>
              <p className="mt-1 text-xs font-semibold">{loading ? 'Checking…' : latestSourceAsOf ? formatDate(latestSourceAsOf) : 'Not recorded'}</p>
              {!loading && sourceIsStale && <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-[#a16b36]">Older than 48 hours · may be stale</p>}
            </div>
          </div>
          <div className="mt-5 border-l-2 border-[#a16b36] bg-[#fbf7ed] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">Source quality notice</p>
            <p className="mt-1 text-xs leading-5 text-[#6d6048]">Imported historical snapshots are marked unverified until independently checked. Some records use a lower-bound or bids-only basis; they must not be presented as exact multiples.</p>
            {duplicateCopies > 0 && <p className="mt-2 text-xs leading-5 text-[#6d6048]">{duplicateCopies.toLocaleString('en-IN')} exact duplicate copies are suppressed in this view; the original source rows remain stored in the database.</p>}
          </div>
        </section>

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex w-full flex-col gap-4 sm:max-w-2xl sm:flex-row">
            <label className="min-w-0 flex-1">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#77796f]">Search IPO or category</span>
              <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Company, symbol or category…" className="w-full border border-[#deded4] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
            </label>
            <label className="sm:w-48">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#77796f]">Investor category</span>
              <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }} className="w-full border border-[#deded4] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]">
                {['All', 'QIB', 'NII', 'RII', 'EMP', 'SH', 'PH', 'Total'].map((category) => <option key={category} value={category}>{category === 'All' ? 'All categories' : category}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#77796f]">{loading ? 'Loading subscription records…' : `${filtered.length.toLocaleString('en-IN')} matching records`}</p>
            <button type="button" onClick={exportFilteredSubscriptions} disabled={loading || filtered.length === 0} className="border border-[#28734d] px-4 py-2 text-xs font-bold text-[#28734d] hover:bg-[#e8eee7] disabled:opacity-50">Export loaded filtered rows</button>
          </div>
        </div>

        {loadWarning && <p role="status" className="mb-4 border border-[#e1d2ad] bg-[#fbf7ed] px-4 py-3 text-xs text-[#785b24]">{loadWarning}</p>}

        {error ? (
          <div role="alert" className="border border-[#d9b6a7] bg-[#f6ebe5] p-5 text-sm text-[#8b4935]">{error}</div>
        ) : (
          <div className="overflow-x-auto border-y border-[#d8d8cc]">
            <div className="grid min-w-[1100px] grid-cols-[2fr_0.9fr_0.9fr_1.2fr_1fr_0.9fr_0.9fr] gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.2px] text-[#77796f]">
              <span>IPO</span><span>Category</span><span>Subscribed</span><span>Source as of</span><span>Basis</span><span>Snapshot</span><span>Data status</span>
            </div>
            {loading && records.length === 0 ? (
              <div className="flex min-h-56 min-w-[1100px] items-center justify-center border-t border-[#d8d8cc] text-sm text-[#77796f]">Loading subscription snapshots…</div>
            ) : visible.length ? visible.map((row) => (
              <div key={row.id} className="grid min-w-[1100px] grid-cols-[2fr_0.9fr_0.9fr_1.2fr_1fr_0.9fr_0.9fr] gap-4 border-t border-[#d8d8cc] py-5 text-sm">
                <div>
                  {row.slug ? <Link href={`/ipo/${encodeURIComponent(row.slug)}`} className="font-semibold hover:text-[#28734d]">{row.company_name || 'Unmatched IPO'}</Link> : <p className="font-semibold">{row.company_name || 'Unmatched IPO'}</p>}
                  {row.symbol && <p className="mt-1 text-xs text-[#77796f]">{row.symbol}</p>}
                  {row.source_url && <a href={row.source_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[10px] text-[#28734d] underline">Source</a>}
                </div>
                <span>{row.category}</span>
                <span className="font-semibold">{row.subscription_times == null ? 'Not available' : `${Number(row.subscription_times).toFixed(2)}×`}</span>
                <span className="text-xs text-[#686b62]">{formatDate(row.source_as_of || row.recorded_at)}</span>
                <span className="text-xs">{row.basis ? row.basis.replace(/_/g, ' ') : 'Not specified'}</span>
                <span className="text-xs font-semibold">{row.is_final === true ? 'Final' : row.is_final === false ? 'Interim' : 'Unknown'}</span>
                <span className="text-xs font-semibold text-[#a16b36]">{row.data_status || 'unknown'}</span>
              </div>
            )) : (
              <div className="flex min-h-56 min-w-[950px] flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
                <h3 className="text-xl font-semibold">No subscription records found.</h3>
                <p className="mt-2 text-sm text-[#77796f]">Try another company name or category.</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-xs text-[#77796f]">Page {page + 1} of {totalPages} · 25 records per page</p>
          <div className="flex gap-2">
            <button disabled={page === 0 || loading} onClick={() => setPage((current) => Math.max(0, current - 1))} className="border border-[#d2d2c7] px-4 py-2 text-sm disabled:opacity-40">Previous</button>
            <button disabled={page + 1 >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))} className="border border-[#d2d2c7] px-4 py-2 text-sm disabled:opacity-40">Next</button>
          </div>
        </div>
        {hasMore && (
          <div className="mt-6 flex justify-center">
            <button type="button" onClick={() => void loadMoreSubscriptions()} disabled={loading} className="rounded-full bg-[#28734d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#205b3d] disabled:opacity-50">
              {loading ? 'Loading older snapshots…' : 'Load more subscription history'}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
