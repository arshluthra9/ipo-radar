'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type SubscriptionCategory = {
  category: string;
  times: number;
  bid_count: number | null;
  offered_count: number | null;
  application_count: number | null;
};

type PreviewRecord = {
  symbol?: string | null;
  slug?: string | null;
  company_name?: string | null;
  year?: number | string | null;
  stage?: string | null;
  price_band?: string | null;
  open_date?: string | null;
  close_date?: string | null;
  listing_date?: string | null;
  board?: string | null;
  exchange?: string | null;
  ipo_match?: { status: string; id?: string; company_name?: string; slug?: string; symbol?: string };
  subscription?: {
    as_of?: string | null;
    venue?: string | null;
    final?: boolean;
    basis?: string | null;
    total_bid?: number | null;
    total_offered?: number | null;
    categories?: SubscriptionCategory[];
  };
  raw?: Record<string, unknown>;
};

type PreviewResult = {
  mode?: string;
  source?: string;
  fetched_at?: string;
  total_records_detected?: number;
  matching_records?: number;
  records_returned?: number;
  records?: PreviewRecord[];
  import_available?: boolean;
  warning?: string;
  error?: string;
  message?: string;
  imported?: number;
  company_name?: string;
  symbol?: string;
  data_status?: string;
  source_as_of?: string;
  rows?: Array<{ id: string; category: string; subscription_times: number }>;
};

export default function AdminSourcesPage() {
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [source, setSource] = useState<'issues' | 'subscriptions'>('issues');
  const [year, setYear] = useState('2026');
  const [stage, setStage] = useState('any');
  const [searchText, setSearchText] = useState('');
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function invokeSource(action: 'preview' | 'import') {
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-source-preview', {
      body: {
        action,
        source,
        limit: 100,
        year: year === 'all' ? null : Number(year),
        stage,
        search: searchText,
      },
    });
    if (invokeError) throw new Error(invokeError.message || 'Could not contact the source service.');
    if (data?.error) throw new Error(data.message || data.error);
    return data as PreviewResult;
  }

  async function runPreview() {
    setLoading(true);
    setError('');
    setNotice('');
    setResult(null);
    try {
      setResult(await invokeSource('preview'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The preview request failed.');
    } finally {
      setLoading(false);
    }
  }

  async function confirmImport() {
    setImporting(true);
    setError('');
    setNotice('');
    try {
      const imported = await invokeSource('import');
      setResult(null);
      setNotice(
        `Imported ${imported.imported ?? 0} subscription rows for ${imported.company_name || searchText} (${imported.symbol || searchText}). Status: ${imported.data_status || 'unverified'}. No GMP or listing-gain values were created.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  }

  const record = result?.records?.[0];
  const categories = record?.subscription?.categories || [];

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">
          ← Back to Admin
        </Link>

        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          IPO RADAR / Data operations
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Source Preview<span className="text-[#28734d]">.</span>
        </h1>
        <Link href="/admin/bulk-import" className="mt-5 inline-flex border border-[#28734d] px-4 py-3 text-sm font-semibold text-[#28734d] hover:bg-[#edf6ef]">Open bulk IPO import →</Link>
        <Link href="/admin/subscription-import" className="ml-3 mt-5 inline-flex border border-[#28734d] px-4 py-3 text-sm font-semibold text-[#28734d] hover:bg-[#edf6ef]">Open subscription backfill →</Link>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#686b62]">
          Preview source records first. Subscription imports require a separate confirmation and are stored with their original timestamp and secondary-source provenance.
        </p>

        <section className="mt-9 border border-[#deded4] bg-white p-5 sm:p-7">
          <div className="grid gap-5 sm:grid-cols-4">
            <div>
              <label htmlFor="source" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Data source</label>
              <select id="source" value={source} onChange={(event) => setSource(event.target.value as 'issues' | 'subscriptions')} className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]">
                <option value="issues">IPO issue index — company and issue records</option>
                <option value="subscriptions">Subscription API — category-wise demand</option>
              </select>
            </div>
            <div>
              <label htmlFor="year" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">IPO year</label>
              <select id="year" value={year} onChange={(event) => setYear(event.target.value)} className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]">
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
                <option value="all">All years</option>
              </select>
            </div>
            <div>
              <label htmlFor="record-search" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Company or symbol</label>
              <input id="record-search" type="search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="e.g. INTEGRIS, TMCINDIA" className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
            </div>
            <div>
              <label htmlFor="stage" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">IPO stage</label>
              <select id="stage" value={stage} onChange={(event) => setStage(event.target.value)} className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]">
                <option value="any">All stages</option>
                <option value="upcoming">Upcoming</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="post_listing">Post-listing</option>
              </select>
            </div>
          </div>
          <button type="button" onClick={runPreview} disabled={loading || importing} className="mt-5 rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205c3d] disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Searching source…' : 'Preview source records'}
          </button>
        </section>

        {error && <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mt-6 border border-[#b8d8c3] bg-[#edf6ef] p-4 text-sm leading-6 text-[#205c3d]">{notice}</div>}

        {result && (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="border border-[#deded4] bg-white p-5">
                <p className="text-xs uppercase tracking-wider text-[#77796f]">Records in source</p>
                <p className="mt-2 text-3xl font-semibold">{result.total_records_detected ?? '—'}</p>
              </div>
              <div className="border border-[#deded4] bg-white p-5">
                <p className="text-xs uppercase tracking-wider text-[#77796f]">Matching your filters</p>
                <p className="mt-2 text-3xl font-semibold">{result.matching_records ?? result.records_returned ?? '—'}</p>
              </div>
              <div className="border border-[#deded4] bg-white p-5">
                <p className="text-xs uppercase tracking-wider text-[#77796f]">Fetched at</p>
                <p className="mt-2 break-words text-sm font-semibold">{result.fetched_at ? new Date(result.fetched_at).toLocaleString() : '—'}</p>
              </div>
            </section>

            <div className="mt-6 border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <strong>Source warning:</strong> {result.warning || 'No database records have been changed.'}
            </div>

            <section className="mt-6 overflow-hidden border border-[#deded4] bg-white">
              <div className="border-b border-[#deded4] px-5 py-4">
                <h2 className="font-semibold">Matching IPO records</h2>
                <p className="mt-1 text-xs text-[#77796f]">Review the mapped values before choosing whether to import.</p>
              </div>
              {!result.records?.length ? (
                <p className="p-6 text-sm text-[#77796f]">No records matched these filters. No database data has been changed.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-[#f1f1e9] text-xs uppercase tracking-wide text-[#686b62]">
                      <tr>
                        <th className="px-4 py-3">Company</th>
                        <th className="px-4 py-3">Symbol</th>
                        <th className="px-4 py-3">Year</th>
                        <th className="px-4 py-3">Board</th>
                        <th className="px-4 py-3">Stage</th>
                        <th className="px-4 py-3">IPO master match</th>
                        <th className="px-4 py-3">Source payload</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.records.map((item, index) => (
                        <tr key={item.slug || item.symbol || index} className="border-t border-[#eeeDE5] align-top">
                          <td className="px-4 py-3 font-semibold">{item.company_name || item.slug || '—'}</td>
                          <td className="px-4 py-3">{item.symbol || '—'}</td>
                          <td className="px-4 py-3">{item.year || '—'}</td>
                          <td className="px-4 py-3">{item.board || '—'}</td>
                          <td className="px-4 py-3">{item.stage || '—'}</td>
                          <td className="px-4 py-3">{item.ipo_match?.status === 'matched' ? 'Existing IPO' : 'Will create unverified IPO record'}</td>
                          <td className="px-4 py-3">
                            <details>
                              <summary className="cursor-pointer font-semibold text-[#28734d]">View JSON</summary>
                              <pre className="mt-2 max-w-xl overflow-auto whitespace-pre-wrap break-all bg-[#f7f6f1] p-3 text-xs">{JSON.stringify(item.raw || item, null, 2)}</pre>
                            </details>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {source === 'subscriptions' && record && (
              <section className="mt-6 border border-[#deded4] bg-white p-5 sm:p-7">
                <h2 className="text-lg font-semibold">Subscription import preview</h2>
                <p className="mt-1 text-sm text-[#686b62]">{record.company_name} · {record.symbol}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="bg-[#f7f6f1] p-3"><p className="text-xs text-[#77796f]">Source snapshot</p><p className="mt-1 text-sm font-semibold">{record.subscription?.as_of ? new Date(record.subscription.as_of).toLocaleString() : 'Missing timestamp'}</p></div>
                  <div className="bg-[#f7f6f1] p-3"><p className="text-xs text-[#77796f]">Integrity</p><p className="mt-1 text-sm font-semibold">{record.subscription?.final ? 'Final' : 'Not final'} · {record.subscription?.basis || 'Unknown basis'}</p></div>
                  <div className="bg-[#f7f6f1] p-3"><p className="text-xs text-[#77796f]">Exchange feed</p><p className="mt-1 text-sm font-semibold">{record.subscription?.venue?.toUpperCase() || 'Not specified'}</p></div>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#deded4] text-xs uppercase text-[#77796f]">
                      <tr><th className="py-2 pr-4">Category</th><th className="py-2 pr-4">Times</th><th className="py-2 pr-4">Bids</th><th className="py-2 pr-4">Offered</th><th className="py-2">Applications</th></tr>
                    </thead>
                    <tbody>
                      {categories.map((category) => (
                        <tr key={category.category} className="border-b border-[#eeeDE5]">
                          <td className="py-3 pr-4 font-semibold">{category.category}</td>
                          <td className="py-3 pr-4">{category.times.toFixed(2)}×</td>
                          <td className="py-3 pr-4">{category.bid_count?.toLocaleString('en-IN') ?? '—'}</td>
                          <td className="py-3 pr-4">{category.offered_count?.toLocaleString('en-IN') ?? '—'}</td>
                          <td className="py-3">{category.application_count?.toLocaleString('en-IN') ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#686b62]">
                  If no IPO master record exists, confirmation creates a minimal IPO entry marked <strong>unverified</strong>. Subscription values are also marked unverified because this is a secondary data mirror. Null source fields remain null; no GMP, listing gain, issue size or listing price is inferred.
                </p>
                {result.import_available && record.subscription?.final && ['exact', 'lower_bound'].includes(record.subscription.basis || '') && categories.length > 0 && (
                  <button type="button" onClick={confirmImport} disabled={importing || loading} className="mt-5 rounded-lg bg-[#20251f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#343b33] disabled:cursor-not-allowed disabled:opacity-50">
                    {importing ? 'Importing…' : 'Confirm & import this IPO'}
                  </button>
                )}
                {(!record.subscription?.final || !['exact', 'lower_bound'].includes(record.subscription.basis || '') || categories.length === 0) && (
                  <p className="mt-4 text-sm font-medium text-amber-800">Import disabled: source snapshot is not final, has an unsupported basis, or contains no numeric subscription multiples.</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
