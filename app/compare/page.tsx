'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  exchange: string | null;
  ipo_type: string | null;
  sector: string | null;
  status: string | null;
  price_band: string | null;
  issue_price: number | null;
  issue_size: number | null;
  lot_size: number | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  listing_gain_percent: number | null;
  data_status: string | null;
  source_name: string | null;
  source_url: string | null;
};

const fields: { label: string; value: (ipo: IPO) => string }[] = [
  { label: 'Symbol', value: (ipo) => ipo.symbol || 'Not available' },
  { label: 'Exchange', value: (ipo) => ipo.exchange || 'Not available' },
  { label: 'IPO type', value: (ipo) => ipo.ipo_type || 'Not available' },
  { label: 'Sector', value: (ipo) => ipo.sector || 'Not available' },
  { label: 'Issue price / band', value: (ipo) => ipo.price_band || (ipo.issue_price != null ? `₹${Number(ipo.issue_price).toLocaleString('en-IN')}` : 'Not available') },
  { label: 'Issue size', value: (ipo) => ipo.issue_size != null ? `₹${Number(ipo.issue_size).toLocaleString('en-IN')} Cr` : 'Not available' },
  { label: 'Lot size', value: (ipo) => ipo.lot_size != null ? `${Number(ipo.lot_size).toLocaleString('en-IN')} shares` : 'Not available' },
  { label: 'Opening date', value: (ipo) => formatDate(ipo.open_date) },
  { label: 'Closing date', value: (ipo) => formatDate(ipo.close_date) },
  { label: 'Listing date', value: (ipo) => formatDate(ipo.listing_date) },
  { label: 'Listing-day return', value: (ipo) => ipo.listing_gain_percent != null ? `${Number(ipo.listing_gain_percent) > 0 ? '+' : ''}${Number(ipo.listing_gain_percent).toFixed(2)}%` : 'Not available' },
  { label: 'Current stage', value: (ipo) => ipo.status || 'Not available' },
  { label: 'Data status', value: (ipo) => ipo.data_status || 'Unknown' },
];

function formatDate(value: string | null) {
  if (!value) return 'Not announced';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ComparePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<IPO[]>([]);
  const [selected, setSelected] = useState<IPO[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  async function searchIPOs() {
    const term = query.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!term) return;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const { data, error: searchError } = await supabase
        .from('ipos')
        .select('id, company_name, slug, symbol, exchange, ipo_type, sector, status, price_band, issue_price, issue_size, lot_size, open_date, close_date, listing_date, listing_gain_percent, data_status, source_name, source_url')
        .eq('market', 'India')
        .eq('is_duplicate', false)
        .or(`company_name.ilike.%${term}%,symbol.ilike.%${term}%`)
        .order('company_name', { ascending: true })
        .limit(10);

      if (searchError) throw searchError;
      setResults((data || []) as IPO[]);
    } catch {
      setError('Could not search the IPO database. Please try again.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function addIPO(ipo: IPO) {
    if (selected.some((item) => item.id === ipo.id) || selected.length >= 3) return;
    setSelected((current) => [...current, ipo]);
  }

  function exportComparison() {
    const csvCell = (value: unknown) => {
      const raw = String(value ?? '');
      const safe = /^[=+@-]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const headers = ['Metric', ...selected.map((ipo) => ipo.company_name)];
    const rows = fields.map((field) => [field.label, ...selected.map((ipo) => field.value(ipo))]);
    rows.push(['Recorded source', ...selected.map((ipo) => ipo.source_name || ipo.source_url || 'Not recorded')]);
    rows.push(['Source URL', ...selected.map((ipo) => ipo.source_url || 'Not recorded')]);
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ipo-radar-comparison-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] px-6 py-14 text-[#20251f] sm:py-20">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Research desk / Side-by-side</p>
        <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">Compare IPOs<span className="text-[#28734d]">.</span></h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-[#686b62]">Put up to three Indian IPOs side by side. Compare issue structure, dates, sector and available listing outcomes using the records in IPO RADAR.</p>
          </div>
          <div className="border-l-2 border-[#28734d] pl-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Comparison slots</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{selected.length} / 3</p>
          </div>
        </div>

        <section className="mt-10 border-y border-[#deded4] py-8">
          <label htmlFor="compare-search" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Find an IPO to compare</label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input id="compare-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void searchIPOs(); }} placeholder="Search by company name or symbol..." className="min-w-0 flex-1 border border-[#d5d5ca] bg-transparent px-5 py-4 text-sm outline-none focus:border-[#28734d]" />
            <button type="button" onClick={() => void searchIPOs()} disabled={!query.trim() || loading} className="bg-[#28734d] px-7 py-4 text-sm font-bold text-white hover:bg-[#205d3e] disabled:opacity-50">{loading ? 'Searching…' : 'Search IPOs'}</button>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          {searched && !loading && !error && (
            <div className="mt-5 divide-y divide-[#deded4] border-y border-[#deded4]">
              {results.length ? results.map((ipo) => {
                const alreadyAdded = selected.some((item) => item.id === ipo.id);
                return (
                  <div key={ipo.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-semibold">{ipo.company_name}</p>
                      <p className="mt-1 text-xs text-[#77796f]">{[ipo.symbol, ipo.ipo_type, ipo.status].filter(Boolean).join(' · ') || 'Indian IPO'}</p>
                    </div>
                    <button type="button" onClick={() => addIPO(ipo)} disabled={alreadyAdded || selected.length >= 3} className="border border-[#28734d] px-4 py-2 text-xs font-bold text-[#08783a] hover:bg-[#edf5ef] disabled:cursor-not-allowed disabled:opacity-40">{alreadyAdded ? 'Added' : selected.length >= 3 ? 'Limit reached' : 'Add to comparison'}</button>
                  </div>
                );
              }) : <p className="py-6 text-sm text-[#77796f]">No matching Indian IPOs found. Try another company name.</p>}
            </div>
          )}
        </section>

        {selected.length > 0 ? (
          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Side-by-side view</p>
                <h2 className="mt-2 text-2xl font-semibold">Comparison table</h2>
              </div>
              <div className="flex flex-wrap gap-4">
                <button type="button" onClick={exportComparison} className="text-xs font-bold text-[#28734d] underline hover:text-[#20251f]">Export comparison</button>
                <button type="button" onClick={() => setSelected([])} className="text-xs font-bold text-[#77796f] underline hover:text-[#20251f]">Clear comparison</button>
              </div>
            </div>
            <div className="mt-6 overflow-x-auto border-y border-[#d8d8cc]">
          <p className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#89938b] md:hidden">Swipe horizontally to compare all IPO details</p>
              <table className="w-full min-w-[720px] table-fixed text-left text-sm">
                <thead>
                  <tr className="border-b border-[#d8d8cc]">
                    <th className="w-40 py-5 pr-4 text-xs uppercase tracking-wider text-[#77796f]">Metric</th>
                    {selected.map((ipo) => <th key={ipo.id} className="px-4 py-5 align-top">
                      <p className="font-semibold leading-5">{ipo.company_name}</p>
                      {ipo.symbol && <p className="mt-1 text-xs font-normal text-[#77796f]">{ipo.symbol}</p>}
                      <div className="mt-3 flex flex-wrap gap-3">
                        <Link href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`} className="text-xs font-bold text-[#28734d] underline">View profile</Link>
                        <button type="button" onClick={() => setSelected((current) => current.filter((item) => item.id !== ipo.id))} className="text-xs text-[#77796f] underline">Remove</button>
                      </div>
                    </th>)}
                    {selected.length < 3 && <th className="px-4 py-5 text-xs font-normal text-[#999a91]">Add another IPO above</th>}
                  </tr>
                </thead>
                <tbody>
                  {fields.map((field) => <tr key={field.label} className="border-b border-[#eeede5]">
                    <th className="py-4 pr-4 text-xs font-semibold text-[#77796f]">{field.label}</th>
                    {selected.map((ipo) => <td key={ipo.id} className="px-4 py-4 align-top font-medium">{field.value(ipo)}</td>)}
                    {selected.length < 3 && <td className="px-4 py-4 text-xs text-[#b0b0a6]">—</td>}
                  </tr>)}
                  <tr className="border-b border-[#eeede5]">
                    <th className="py-4 pr-4 text-xs font-semibold text-[#77796f]">Recorded source</th>
                    {selected.map((ipo) => <td key={ipo.id} className="px-4 py-4 align-top text-xs">{ipo.source_url ? <a href={ipo.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#28734d] underline">{ipo.source_name || 'Open source'}</a> : ipo.source_name || 'Not recorded'}</td>)}
                    {selected.length < 3 && <td className="px-4 py-4">—</td>}
                  </tr>
                </tbody>
              </table>
            </div>
            {selected.some((ipo) => ipo.data_status !== 'verified') && <div className="mt-6 border border-[#d8c9a9] bg-[#fbf7ed] p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">Data quality notice</p>
              <p className="mt-2 text-sm leading-6 text-[#6d6048]">At least one selected IPO contains unverified or incomplete master data. Missing values are shown as unavailable, not estimated. Check the linked source documents before relying on the comparison.</p>
            </div>}
          </section>
        ) : (
          <div className="mt-10 flex min-h-56 flex-col items-center justify-center border border-dashed border-[#d5d5ca] px-6 text-center">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Build your comparison</p>
            <h2 className="mt-3 text-xl font-semibold">Choose two or three IPOs</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#77796f]">Search for a company above and add it to the table. You can compare one IPO first, then add others.</p>
          </div>
        )}

        <p className="mt-10 text-xs leading-6 text-[#77796f]">IPO RADAR comparisons are for research and education. Database records may be incomplete, delayed or unverified. This tool does not rank IPOs or recommend an investment.</p>
      </div>
    </main>
  );
}
