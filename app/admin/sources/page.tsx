'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type PreviewRecord = {
  symbol?: string | null;
  slug?: string | null;
  company_name?: string | null;
  market?: string | null;
  board?: string | null;
  status?: string | null;
  stage?: string | null;
  year?: number | string | null;
  as_of?: string | null;
  price_band?: string | null;
  issue_size?: number | string | null;
  raw?: Record<string, unknown>;
};

type PreviewResult = {
  mode?: string;
  source?: string;
  source_key?: string;
  fetched_at?: string;
  total_records_detected?: number;
  matching_records?: number;
  records_returned?: number;
  filters?: { year?: number | null; stage?: string };
  records?: PreviewRecord[];
  warning?: string;
  error?: string;
  message?: string;
  upstream_status?: number;
};

export default function AdminSourcesPage() {
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<'issues' | 'subscriptions'>('issues');
  const [year, setYear] = useState('2026');
  const [stage, setStage] = useState('any');
  const [searchText, setSearchText] = useState('');
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [error, setError] = useState('');

  async function runPreview() {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke(
        'ipo-source-preview',
        { body: { source, limit: 100, year: year === 'all' ? null : Number(year), stage, search: searchText } }
      );

      if (invokeError) {
        setError(invokeError.message || 'Could not contact the data preview service.');
      } else if (data?.error) {
        setError(data.message || data.error);
        setResult(data as PreviewResult);
      } else {
        setResult(data as PreviewResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The preview request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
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
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#686b62]">
          Search the public IPO feeds by company, symbol, listing year and lifecycle stage. Inspect source records before any import.
          This administrator-only tool never writes to your IPO database.
        </p>

        <section className="mt-9 border border-[#deded4] bg-white p-5 sm:p-7">
          <div className="grid gap-5 sm:grid-cols-4">
            <div>
              <label htmlFor="source" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                Data source
              </label>
              <select
                id="source"
                value={source}
                onChange={(event) => setSource(event.target.value as 'issues' | 'subscriptions')}
                className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              >
                <option value="issues">IPO issue index — company and issue records</option>
                <option value="subscriptions">Subscription API — category-wise demand</option>
              </select>
            </div>
            <div>
              <label htmlFor="year" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                IPO year
              </label>
              <select
                id="year"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
                <option value="all">All years</option>
              </select>
            </div>
            <div>
              <label htmlFor="record-search" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                Company or symbol
              </label>
              <input
                id="record-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="e.g. INTEGRIS, TMCINDIA"
                className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </div>
            <div>
              <label htmlFor="stage" className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                IPO stage
              </label>
              <select
                id="stage"
                value={stage}
                onChange={(event) => setStage(event.target.value)}
                className="mt-3 block w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              >
                <option value="any">All stages</option>
                <option value="upcoming">Upcoming</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="post_listing">Post-listing</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={runPreview}
            disabled={loading}
            className="mt-5 rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205c3d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Searching source…' : 'Find IPO records'}
          </button>
        </section>

        {error && (
          <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {result && !result.error && (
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
              <strong>Preview only:</strong> {result.warning || 'No database records were changed.'}
            </div>

            <section className="mt-6 overflow-hidden border border-[#deded4] bg-white">
              <div className="border-b border-[#deded4] px-5 py-4">
                <h2 className="font-semibold">Matching IPO records</h2>
                <p className="mt-1 text-xs text-[#77796f]">
                  Showing up to 100 matches. Click “View JSON” to inspect a complete source record.
                </p>
              </div>
              {!result.records?.length ? (
                <p className="p-6 text-sm text-[#77796f]">
                  No records matched these filters. Try All stages or All years. No database data has been changed.
                </p>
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
                        <th className="px-4 py-3">Source payload</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.records.map((record, index) => (
                        <tr key={record.slug || record.symbol || index} className="border-t border-[#eeeDE5] align-top">
                          <td className="px-4 py-3 font-semibold">{record.company_name || record.slug || '—'}</td>
                          <td className="px-4 py-3">{record.symbol || '—'}</td>
                          <td className="px-4 py-3">{record.year || '—'}</td>
                          <td className="px-4 py-3">{record.board || '—'}</td>
                          <td className="px-4 py-3">{record.stage || record.status || '—'}</td>
                          <td className="px-4 py-3">
                            <details>
                              <summary className="cursor-pointer font-semibold text-[#28734d]">View JSON</summary>
                              <pre className="mt-2 max-w-xl overflow-auto whitespace-pre-wrap break-all bg-[#f7f6f1] p-3 text-xs">{JSON.stringify(record.raw || record, null, 2)}</pre>
                            </details>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
