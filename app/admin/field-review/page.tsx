'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string; company_name: string; symbol: string | null; slug: string | null;
  open_date: string | null; close_date: string | null; listing_date: string | null;
  status: string | null; source_stage: string | null; price_band: string | null;
  issue_size: number | string | null; lot_size: number | null;
  source_name: string | null; source_url: string | null; data_status: string | null;
};
type MissingKey = 'symbol' | 'open' | 'close' | 'price' | 'size' | 'lot';
const filters: { value: MissingKey | 'all'; label: string }[] = [
  { value: 'all', label: 'All incomplete records' }, { value: 'symbol', label: 'Missing exchange symbol' },
  { value: 'open', label: 'Missing opening date' }, { value: 'close', label: 'Missing closing date' },
  { value: 'price', label: 'Missing price band' }, { value: 'size', label: 'Missing issue size' },
  { value: 'lot', label: 'Missing lot size' },
];
function missing(row: IPO, key: MissingKey) {
  if (key === 'symbol') return !row.symbol?.trim();
  if (key === 'open') return !row.open_date;
  if (key === 'close') return !row.close_date;
  if (key === 'price') return !row.price_band?.trim();
  if (key === 'size') return row.issue_size === null || row.issue_size === undefined || row.issue_size === '';
  return row.lot_size === null || row.lot_size === undefined;
}
function dateLabel(value: string | null) {
  if (!value) return 'Not recorded';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}
function stageLabel(row: IPO) {
  if (row.source_stage === 'drhp_filed') return 'DRHP filed';
  if (row.source_stage === 'sebi_observations') return 'SEBI observations';
  if (row.source_stage === 'rhp_filed') return 'RHP filed';
  if (row.source_stage === 'announced') return 'Announced';
  return row.status || 'Unknown';
}
export default function AdminFieldReviewPage() {
  const [rows, setRows] = useState<IPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MissingKey | 'all'>('all');
  const [visible, setVisible] = useState(50);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { window.location.replace('/login'); return; }
      const { data: admin } = await supabase.from('admin_users').select('user_id').eq('user_id', auth.user.id).maybeSingle();
      if (!admin) { window.location.replace('/dashboard'); return; }
      const collected: IPO[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error: queryError } = await supabase.from('ipos')
          .select('id,company_name,symbol,slug,open_date,close_date,listing_date,status,source_stage,price_band,issue_size,lot_size,source_name,source_url,data_status')
          .eq('market', 'India').order('open_date', { ascending: false, nullsFirst: false }).range(from, from + 999);
        if (queryError) { if (!cancelled) setError(queryError.message); break; }
        collected.push(...((data || []) as IPO[]));
        if (!data || data.length < 1000) break;
      }
      if (!cancelled) { setRows(collected); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, []);
  const counts = useMemo(() => ({
    symbol: rows.filter((r) => missing(r, 'symbol')).length,
    open: rows.filter((r) => missing(r, 'open')).length,
    close: rows.filter((r) => missing(r, 'close')).length,
    price: rows.filter((r) => missing(r, 'price')).length,
    size: rows.filter((r) => missing(r, 'size')).length,
    lot: rows.filter((r) => missing(r, 'lot')).length,
  }), [rows]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      const hasMissing = filter === 'all'
        ? filters.slice(1).some((item) => missing(row, item.value as MissingKey))
        : missing(row, filter);
      const matches = !term || [row.company_name, row.symbol || '', row.slug || ''].some((v) => v.toLowerCase().includes(term));
      return hasMissing && matches;
    });
  }, [rows, search, filter]);
  useEffect(() => { setVisible(50); }, [search, filter]);
  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / DATA OPERATIONS</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">Field completeness review</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#686b62]">Find IPO records with missing core fields. This workspace is read-only: it never guesses or fills figures.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/admin/data-review" className="border border-[#deded4] bg-white px-4 py-2.5 text-sm font-bold">Duplicate review</Link><Link href="/admin" className="border border-[#deded4] bg-white px-4 py-2.5 text-sm font-bold">Back to Admin</Link></div>
        </div>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">India IPO records</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : rows.length.toLocaleString('en-IN')}</p></div>
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Missing lot size</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : counts.lot.toLocaleString('en-IN')}</p></div>
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Missing issue size</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : counts.size.toLocaleString('en-IN')}</p></div>
        </div>
        <div className="mb-5 border border-[#e5d4ae] bg-[#fbf7ed] p-4 text-sm leading-6 text-[#765b20]">Missing data does not always mean an error. Pre-IPO filing stages may not yet have an exchange symbol, price band, lot size or confirmed dates. Confirm each field from the relevant RHP/prospectus or exchange notice before editing.</div>
        {error && <div role="alert" className="mb-5 border border-[#e7c2b9] bg-[#fbf1ef] p-4 text-sm text-[#963f31]">Could not load records: {error}</div>}
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_280px]">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company, symbol or slug…" className="min-w-0 border border-[#deded4] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
          <select value={filter} onChange={(event) => setFilter(event.target.value as MissingKey | 'all')} className="border border-[#deded4] bg-white px-4 py-3 text-sm">{filters.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        </div>
        <div className="mb-4 flex flex-wrap gap-2 text-xs">{filters.slice(1).map((item) => <button key={item.value} onClick={() => setFilter(item.value as MissingKey)} className={'border px-3 py-2 font-semibold ' + (filter === item.value ? 'border-[#28734d] bg-[#eaf2ec] text-[#205d3e]' : 'border-[#deded4] bg-white text-[#686b62]')}>{item.label.replace('Missing ', '')}: {loading ? '—' : counts[item.value as MissingKey].toLocaleString('en-IN')}</button>)}</div>
        <div className="mb-3 text-sm text-[#686b62]">{loading ? 'Loading records…' : filtered.length.toLocaleString('en-IN') + ' records match this review filter'}</div>
        {loading ? <div className="border border-[#deded4] bg-white p-10 text-center text-sm text-[#686b62]">Loading India IPO records in batches…</div> :
          filtered.length === 0 ? <div className="border border-[#deded4] bg-white p-10 text-center text-sm text-[#686b62]">No records match this filter.</div> :
          <div className="space-y-3">
            {filtered.slice(0, visible).map((row) => {
              const absent = filters.slice(1).filter((item) => missing(row, item.value as MissingKey)).map((item) => item.label.replace('Missing ', ''));
              return (
                <article key={row.id} className="border border-[#deded4] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-bold">{row.company_name}</h2><p className="mt-1 text-xs text-[#77796f]">{row.symbol || 'No symbol'} · {stageLabel(row)} · {row.data_status || 'unverified'}</p></div><Link href={'/ipo/' + (row.slug || row.id)} className="text-xs font-bold text-[#28734d] underline">Open IPO record ↗</Link></div>
                  <div className="mt-4 flex flex-wrap gap-2">{absent.map((item) => <span key={item} className="bg-[#f3eee3] px-2.5 py-1 text-[10px] font-bold uppercase text-[#765b20]">Missing {item}</span>)}</div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                    <div><dt className="text-[#77796f]">Open</dt><dd className="mt-1 font-semibold">{dateLabel(row.open_date)}</dd></div><div><dt className="text-[#77796f]">Close</dt><dd className="mt-1 font-semibold">{dateLabel(row.close_date)}</dd></div><div><dt className="text-[#77796f]">Listing</dt><dd className="mt-1 font-semibold">{dateLabel(row.listing_date)}</dd></div><div><dt className="text-[#77796f]">Price band</dt><dd className="mt-1 font-semibold">{row.price_band || 'Not recorded'}</dd></div><div><dt className="text-[#77796f]">Issue size</dt><dd className="mt-1 font-semibold">{row.issue_size ?? 'Not recorded'}</dd></div><div><dt className="text-[#77796f]">Lot size</dt><dd className="mt-1 font-semibold">{row.lot_size ?? 'Not recorded'}</dd></div>
                  </dl>
                  <div className="mt-4 border-t border-[#eeeee7] pt-3 text-xs"><p className="text-[#77796f]">Source: {row.source_name || 'Not recorded'}</p>{row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all font-semibold text-[#28734d] underline">Open source ↗</a>}<p className="mt-1 break-all text-[#999a91]">Record ID: {row.id}</p></div>
                </article>
              );
            })}
            {filtered.length > visible && <button onClick={() => setVisible((v) => v + 50)} className="w-full border border-[#deded4] bg-white px-5 py-3 text-sm font-bold text-[#28734d]">Load 50 more records ({(filtered.length - visible).toLocaleString('en-IN')} remaining)</button>}
          </div>
        }
      </div>
    </main>
  );
}
