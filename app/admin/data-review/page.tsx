'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  symbol: string | null;
  slug: string | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  status: string | null;
  source_name: string | null;
  source_url: string | null;
  data_status: string | null;
  data_quality_flags: string[] | null;
};

type DuplicateGroup = { key: string; rows: IPO[]; sameWindow: boolean };

function normalizeName(value: string) {
  return value.toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(private limited|public limited|limited|ltd|pvt|incorporated|inc)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
}

export default function AdminDataReviewPage() {
  const [rows, setRows] = useState<IPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'same-window' | 'different-window'>('all');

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
          .select('id,company_name,symbol,slug,open_date,close_date,listing_date,status,source_name,source_url,data_status,data_quality_flags')
          .eq('market', 'India').order('company_name', { ascending: true }).range(from, from + 999);
        if (queryError) { if (!cancelled) setError(queryError.message); break; }
        collected.push(...((data || []) as IPO[]));
        if (!data || data.length < 1000) break;
      }
      if (!cancelled) { setRows(collected); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, IPO[]>();
    for (const row of rows) {
      const key = normalizeName(row.company_name || '');
      if (!key) continue;
      const group = map.get(key) || [];
      group.push(row);
      map.set(key, group);
    }
    return Array.from(map.entries())
      .filter(([, group]) => group.length > 1)
      .map(([key, group]) => ({
        key,
        rows: group.sort((a, b) => (a.open_date || '').localeCompare(b.open_date || '')),
        sameWindow: Boolean(group[0].open_date && group[0].close_date) && group.every((item) => item.open_date === group[0].open_date && item.close_date === group[0].close_date),
      }))
      .sort((a, b) => Number(b.sameWindow) - Number(a.sameWindow) || b.rows.length - a.rows.length);
  }, [rows]);

  const filtered = groups.filter((group) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || group.rows.some((row) =>
      [row.company_name, row.symbol || '', row.slug || ''].some((value) => value.toLowerCase().includes(term))
    );
    const matchesFilter = filter === 'all' || (filter === 'same-window' ? group.sameWindow : !group.sameWindow);
    return matchesSearch && matchesFilter;
  });

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / DATA OPERATIONS</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Duplicate review</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#686b62]">Potential duplicate company names are grouped for human review. Similar names are not proof that two records represent the same issue.</p>
          </div>
          <Link href="/admin" className="border border-[#deded4] bg-white px-4 py-2.5 text-sm font-bold">Back to Admin</Link>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">India records scanned</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : rows.length.toLocaleString('en-IN')}</p></div>
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Name groups to review</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : groups.length.toLocaleString('en-IN')}</p></div>
          <div className="border border-[#deded4] bg-white p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Same issue dates</p><p className="mt-2 text-2xl font-black tabular-nums">{loading ? '—' : groups.filter((group) => group.sameWindow).length.toLocaleString('en-IN')}</p></div>
        </div>

        <div className="mb-5 border border-[#e5d4ae] bg-[#fbf7ed] p-4 text-sm leading-6 text-[#765b20]">
          Safety rule: this screen is read-only. It does not merge, delete, rename or change IPO records. Groups with identical opening and closing dates are stronger candidates, but still require checking the exchange symbol, offer document and source.
        </div>

        {error && <div role="alert" className="mb-5 border border-[#e7c2b9] bg-[#fbf1ef] p-4 text-sm text-[#963f31]">Could not load records: {error}</div>}

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company, symbol or slug…" className="min-w-0 flex-1 border border-[#deded4] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
          <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="border border-[#deded4] bg-white px-4 py-3 text-sm">
            <option value="all">All candidate groups</option>
            <option value="same-window">Same opening & closing dates</option>
            <option value="different-window">Different / missing dates</option>
          </select>
        </div>

        {loading ? <div className="border border-[#deded4] bg-white p-10 text-center text-sm text-[#686b62]">Scanning the India IPO master in batches…</div> :
          filtered.length === 0 ? <div className="border border-[#deded4] bg-white p-10 text-center text-sm text-[#686b62]">No duplicate-name groups match this filter.</div> :
          <div className="space-y-4">
            {filtered.map((group) => (
              <section key={group.key} className="border border-[#deded4] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eeeee7] px-5 py-4">
                  <div><h2 className="font-bold">{group.rows[0].company_name}</h2><p className="mt-1 text-xs text-[#77796f]">Normalized name: {group.key}</p></div>
                  <span className={'px-3 py-1 text-[10px] font-bold uppercase tracking-wide ' + (group.sameWindow ? 'bg-[#f5ecd8] text-[#765b20]' : 'bg-[#ecece6] text-[#66685f]')}>{group.sameWindow ? 'Same issue window' : 'Date mismatch / incomplete'}</span>
                </div>
                <div className="grid gap-0 divide-y divide-[#eeeee7] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                  {group.rows.map((row) => (
                    <article key={row.id} className="min-w-0 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div><p className="font-semibold">{row.company_name}</p><p className="mt-1 text-xs text-[#77796f]">{row.symbol || 'No symbol'} · {row.status || 'Unknown status'}</p></div>
                        <span className="text-[10px] font-bold uppercase text-[#77796f]">{row.data_status || 'unverified'}</span>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                        <div><dt className="text-[#77796f]">Open</dt><dd className="mt-1 font-semibold">{formatDate(row.open_date)}</dd></div>
                        <div><dt className="text-[#77796f]">Close</dt><dd className="mt-1 font-semibold">{formatDate(row.close_date)}</dd></div>
                        <div><dt className="text-[#77796f]">Listing</dt><dd className="mt-1 font-semibold">{formatDate(row.listing_date)}</dd></div>
                        <div><dt className="text-[#77796f]">Slug</dt><dd className="mt-1 break-all font-semibold">{row.slug || '—'}</dd></div>
                      </dl>
                      <div className="mt-4 border-t border-[#eeeee7] pt-3 text-xs">
                        <p className="text-[#77796f]">Source</p>
                        {row.source_url ? <a href={row.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all font-semibold text-[#28734d] underline">{row.source_name || row.source_url}</a> : <p className="mt-1 text-[#77796f]">No source URL stored</p>}
                        <p className="mt-2 break-all text-[#77796f]">Record ID: {row.id}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        }
      </div>
    </main>
  );
}
