'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { logError } from '@/lib/logger';

type GMPRecord = {
  id: string;
  ipo_id: string | null;
  gmp_value: number | null;
  source: string | null;
  source_url: string | null;
  recorded_at: string | null;
  source_recorded_at?: string | null;
  last_seen_at?: string | null;
  data_status: string | null;
  status?: string | null;
  company_name?: string;
  slug?: string | null;
  price_band?: string | null;
  issue_price?: string | number | null;
  listing_date?: string | null;
  ipo_type?: string | null;
};

const HISTORY_PAGE_SIZE = 150;

function recentClosedStart() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const [year, month, day] = [Number(values.year), Number(values.month), Number(values.day)];
  const cutoff = new Date(Date.UTC(year, month - 1, day)); cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  return cutoff.toISOString().slice(0, 10);
}

function issuePrice(record: GMPRecord) {
  const direct = Number(record.issue_price);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const matches = (record.price_band || '').match(/\d+(?:,\d{3})*(?:\.\d+)?/g);
  if (!matches?.length) return null;
  const parsed = Number(matches[matches.length - 1].replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function freshness(value: string | null, hasSourceTimestamp: boolean) {
  const timestampLabel = hasSourceTimestamp ? 'Source timestamp' : 'First captured';
  if (!value) return { label: 'Time not recorded', stale: true };
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return { label: 'Invalid timestamp', stale: true };
  const ageHours = (Date.now() - time) / 3_600_000;
  if (ageHours < 0) return { label: 'Timestamp is in the future', stale: true };
  if (ageHours <= 6) return { label: `${timestampLabel} within 6 hours`, stale: false };
  if (ageHours <= 12) return { label: `${timestampLabel} within 12 hours`, stale: false };
  if (ageHours <= 24) return { label: `${timestampLabel} is over 12 hours old`, stale: true };
  if (ageHours <= 72) return { label: `${timestampLabel} is over 24 hours old`, stale: true };
  return { label: `${timestampLabel} is over 3 days old`, stale: true };
}

function statusLabel(status: string | null) {
  if (status === 'source_checked') return 'Manually verified';
  if (status === 'stale') return 'Marked stale';
  if (status === 'disputed') return 'Disputed';
  if (status === 'unofficial') return 'Unofficial source observation';
  return 'Unverified';
}

export default function GMPClientPage({ initialRecords, initialHistoryOffset, initialHistoryHasMore, initialError = '' }: { initialRecords: GMPRecord[]; initialHistoryOffset: number; initialHistoryHasMore: boolean; initialError?: string }) {
  const [records, setRecords] = useState<GMPRecord[]>(initialRecords);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [search, setSearch] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [ipoView, setIpoView] = useState<'active' | 'listed'>('active');
  const [historyOffset, setHistoryOffset] = useState(initialHistoryOffset);
  const [historyHasMore, setHistoryHasMore] = useState(initialHistoryHasMore);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadGMP(initial = false) {
      if (initial) setLoading(true);
      if (initial) setError('');
      const { data, error: gmpError } = await supabase
        .from('ipo_gmp')
        .select('id, ipo_id, gmp_value, source, source_url, recorded_at, source_recorded_at, last_seen_at, data_status')
        .gte('gmp_value', -10000)
        .lte('gmp_value', 10000)
        .order('last_seen_at', { ascending: false })
        .range(0, HISTORY_PAGE_SIZE - 1);

      if (gmpError) { logError('gmp.load_quotes', gmpError);
        if (!cancelled) {
          if (initial) {
            setError('GMP records could not be loaded right now. Please try again later.');
            setRecords([]);
          }
          setLoading(false);
        }
        return;
      }

      const ids = Array.from(new Set((data || []).map((row) => row.ipo_id).filter((id): id is string => !!id)));
      let companies: { id: string; company_name: string; slug: string | null; price_band: string | null; issue_price: string | number | null; status: string | null; listing_date: string | null; ipo_type: string | null }[] = [];
      if (ids.length) {
        const { data: ipoRows, error: ipoError } = await supabase
          .from('ipos')
          .select('id, company_name, slug, price_band, issue_price, status, listing_date, ipo_type')
          .in('id', ids)
          .eq('is_duplicate', false);
        if (ipoError) { logError('gmp.load_ipos', ipoError);
          if (!cancelled) {
            if (initial) {
              setError('Quotes loaded, but the related IPO names could not be matched.');
              setRecords([]);
            }
            setLoading(false);
          }
          return;
        }
        companies = ipoRows || [];
      }

      const { data: currentIpos, error: currentIposError } = await supabase
        .from('ipos')
        .select('id, company_name, slug, price_band, issue_price, status, listing_date, open_date, close_date, ipo_type')
        .in('status', ['open', 'upcoming', 'closed'])
        .eq('is_duplicate', false)
        .neq('ipo_type', 'ncd')
        .or(`status.in.(open,upcoming),and(status.eq.closed,close_date.gte.${recentClosedStart()})`)
        .limit(200);
      if (currentIposError) {
        if (!cancelled) {
          if (initial) {
            setError('GMP quotes loaded, but current IPO coverage could not be checked.');
            setRecords([]);
          }
          setLoading(false);
        }
        return;
      }

      if (!cancelled) {
        const byId = new Map(companies.map((ipo) => [ipo.id, ipo]));
        const quoteRecords = (data || []).map((row) => ({
          ...row,
          ...(row.ipo_id && byId.has(row.ipo_id) ? byId.get(row.ipo_id) : {}),
        })) as GMPRecord[];
        const quotedIpoIds = new Set(quoteRecords.map((row) => row.ipo_id).filter(Boolean));
        const missingQuoteRecords = (currentIpos || [])
          .filter((ipo) => !quotedIpoIds.has(ipo.id))
          .map((ipo) => ({
            ...ipo,
            id: `missing-${ipo.id}`,
            ipo_id: ipo.id,
            gmp_value: null,
            source: null,
            source_url: null,
            recorded_at: null,
            data_status: null,
          })) as GMPRecord[];
        const indiaToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const visibleMissing = missingQuoteRecords.filter((ipo) => !ipo.listing_date || ipo.listing_date > indiaToday);
        setRecords([...quoteRecords.filter((ipo) => ipo.ipo_type?.toLowerCase() !== 'ncd'), ...visibleMissing]);
        setHistoryOffset((data || []).length);
        setHistoryHasMore((data || []).length === HISTORY_PAGE_SIZE);
        setError('');
        setLoading(false);
      }
    }

    if (initialError) void loadGMP(false);
    const refreshIfVisible = () => {
      if (!cancelled && document.visibilityState === 'visible') void loadGMP(false);
    };
    const refreshTimer = window.setInterval(refreshIfVisible, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [initialError]);


  async function loadMoreHistory() {
    if (historyLoading || !historyHasMore) return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const { data, error: quoteError } = await supabase
        .from('ipo_gmp')
        .select('id, ipo_id, gmp_value, source, source_url, recorded_at, source_recorded_at, last_seen_at, data_status')
        .gte('gmp_value', -10000)
        .lte('gmp_value', 10000)
        .order('last_seen_at', { ascending: false })
        .range(historyOffset, historyOffset + HISTORY_PAGE_SIZE - 1);
      if (quoteError) throw quoteError;
      const ids = Array.from(new Set((data || []).map((row) => row.ipo_id).filter((id): id is string => !!id)));
      let companies: { id: string; company_name: string; slug: string | null; price_band: string | null; issue_price: string | number | null; status: string | null; listing_date: string | null; ipo_type: string | null }[] = [];
      if (ids.length) {
        const { data: ipoRows, error: ipoError } = await supabase
          .from('ipos')
          .select('id, company_name, slug, price_band, issue_price, status, listing_date, ipo_type')
          .in('id', ids)
          .eq('is_duplicate', false);
        if (ipoError) throw ipoError;
        companies = ipoRows || [];
      }
      const byId = new Map(companies.map((ipo) => [ipo.id, ipo]));
      const nextRecords = (data || []).map((row) => ({
        ...row,
        ...(row.ipo_id && byId.has(row.ipo_id) ? byId.get(row.ipo_id) : {}),
      })) as GMPRecord[];
      setRecords((current) => {
        const existing = new Set(current.map((record) => record.id));
        return [...current, ...nextRecords.filter((record) => !existing.has(record.id))];
      });
      setHistoryOffset((current) => current + (data || []).length);
      setHistoryHasMore((data || []).length === HISTORY_PAGE_SIZE);
    } catch (loadError) {
      logError('gmp.load_history', loadError);
      setHistoryError('More GMP observations could not be loaded. Please try again.');
    } finally {
      setHistoryLoading(false);
    }
  }

  const latestRecords = useMemo(() => {
    const groups = new Map<string, GMPRecord[]>();
    records.forEach((record) => {
      const key = record.ipo_id || record.id;
      const group = groups.get(key) || [];
      group.push(record);
      groups.set(key, group);
    });

    return Array.from(groups.values()).map((group) => {
      const sorted = [...group].sort((a, b) =>
        new Date(b.recorded_at || 0).getTime() - new Date(a.recorded_at || 0).getTime()
      );
      const latestBySource = new Map<string, GMPRecord>();
      sorted.forEach((record) => {
        if (!record.source || record.gmp_value == null) return;
        const sourceKey = record.source.trim().toLowerCase();
        if (!latestBySource.has(sourceKey)) latestBySource.set(sourceKey, record);
      });
      const sourceQuotes = Array.from(latestBySource.values()).filter((record) => {
        const value = Number(record.gmp_value);
        return Number.isFinite(value) && Math.abs(value) <= 10000;
      });
      const freshSourceQuotes = sourceQuotes.filter((record) => !freshness(record.source_recorded_at || record.recorded_at, !!record.source_recorded_at).stale && record.data_status !== 'stale' && record.data_status !== 'disputed');
      const numericValues = freshSourceQuotes
        .map((record) => record.gmp_value)
        .filter((value): value is number => value !== null && Number.isFinite(Number(value)))
        .map(Number)
        .sort((a, b) => a - b);
      const historicalValues = sourceQuotes
        .map((record) => record.gmp_value)
        .filter((value): value is number => value !== null && Number.isFinite(Number(value)))
        .map(Number)
        .sort((a, b) => a - b);
      const medianOf = (values: number[]) => {
        const middle = Math.floor(values.length / 2);
        return values.length
          ? values.length % 2
            ? values[middle]
            : (values[middle - 1] + values[middle]) / 2
          : null;
      };
      const sourceMedian = medianOf(numericValues);
      const historicalMedian = medianOf(historicalValues);
      return {
        ...sorted[0],
        gmp_value: sourceMedian,
        historicalMedian,
        historicalSourceQuotes: sourceQuotes,
        historicalSourceCount: sourceQuotes.length,
        historicalLow: historicalValues.length ? historicalValues[0] : null,
        historicalHigh: historicalValues.length ? historicalValues[historicalValues.length - 1] : null,
        historicalDisagreement: historicalValues.length >= 2 && historicalValues[historicalValues.length - 1] - historicalValues[0] >= Math.max(10, Math.abs(historicalMedian || 0) * 0.2),
        sourceQuotes: freshSourceQuotes,
        sourceCount: freshSourceQuotes.length,
        sourceLow: numericValues.length ? numericValues[0] : null,
        sourceHigh: numericValues.length ? numericValues[numericValues.length - 1] : null,
        sourceMedian,
        sourceSpread: numericValues.length > 1 ? numericValues[numericValues.length - 1] - numericValues[0] : 0,
        sourceDisagreement: numericValues.length >= 2 && numericValues[numericValues.length - 1] - numericValues[0] >= Math.max(10, Math.abs(sourceMedian || 0) * 0.2),
      };
    }).sort((a, b) =>
      new Date(b.recorded_at || 0).getTime() - new Date(a.recorded_at || 0).getTime()
    );
  }, [records]);

  const indiaToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const activeRecords = latestRecords.filter((record) => record.status?.toLowerCase() !== 'listed' && (!record.listing_date || record.listing_date > indiaToday));
  const listedRecords = latestRecords.filter((record) => record.status?.toLowerCase() === 'listed' || (!!record.listing_date && record.listing_date <= indiaToday));
  const selectedRecords = ipoView === 'listed' ? listedRecords : activeRecords;
  const filteredLatest = selectedRecords.filter((record) =>
    (record.company_name || 'Unlinked IPO').toLowerCase().includes(search.toLowerCase())
  );

  const quotedCount = activeRecords.filter((record) => record.sourceCount > 0).length;
  const contributingSources = new Set(activeRecords.flatMap((record) => record.sourceQuotes.map((quote) => quote.source).filter((source): source is string => !!source))).size;
  const staleCount = activeRecords.filter((record) => (record.historicalSourceCount > 0 && record.sourceCount === 0) || record.data_status === 'stale').length;
  const historyRecords = records.filter((record) => !record.id.startsWith('missing-'));

  return (
    <main className="min-h-screen radar-interior radar-gmp bg-[#f5f5ef] text-[#17271f]">
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Research desk / Grey market</p>
        <div className="mt-6 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-1.5px] sm:text-6xl sm:tracking-[-2px]">GMP Tracker<span className="text-[#28734d]">.</span></h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#686b62]">
              See the latest unofficial GMP quotes collected from multiple sources. The tracker checks sources automatically every four hours and refreshes this page every 30 minutes while it is open. When fresh quotes disagree, we show the range so you can judge the spread.
            </p>
          </div>
          <div className="rounded-2xl border border-[#deded4] bg-white/70 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Automatic updates</p>
            <p className="mt-2 text-lg font-semibold">Every 4 hours</p>
            <p className="mt-1 text-xs text-[#77796f]">Page refreshes every 30 minutes while open</p>
          </div>
        </div>

        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#deded4] bg-white/70 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">IPOs tracked</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{loading ? '—' : activeRecords.length}</p>
          </div>
          <div className="border border-[#deded4] bg-white/70 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">IPOs with quotes</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{loading ? '—' : quotedCount}</p>
          </div>
          <div className="border border-[#deded4] bg-white/70 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Sources reporting GMP</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{loading ? '—' : contributingSources}</p>
          </div>
          <div className="border border-[#deded4] bg-white/70 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Quotes needing refresh</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{loading ? '—' : staleCount}</p>
          </div>
        </div>

        <section className="mt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Market intelligence</p>
              <h2 className="mt-2 text-2xl font-semibold">{ipoView === 'listed' ? 'Listed IPO GMP history' : 'Current & upcoming IPO GMP'}</h2>
              <p className="mt-1 text-sm text-[#77796f]">{ipoView === 'listed' ? 'Historical source observations for IPOs marked as listed in the IPO directory.' : 'Every open, upcoming and recently closed IPO is listed. Missing source quotes are shown explicitly; available quotes include source-by-source comparison.'}</p>
            </div>
            <label className="block w-full sm:max-w-xs">
              <span className="sr-only">Search IPOs</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search IPO company…"
                className="w-full border border-[#d8d8cc] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="IPO GMP category">
            <button type="button" onClick={() => setIpoView('active')} aria-pressed={ipoView === 'active'} className={`border px-4 py-2 text-sm font-semibold transition ${ipoView === 'active' ? 'border-[#28734d] bg-[#28734d] text-white' : 'border-[#d8d8cc] bg-white text-[#55584f] hover:border-[#28734d]'}`}>
              Open, upcoming & recently closed ({activeRecords.length})
            </button>
            <button type="button" onClick={() => setIpoView('listed')} aria-pressed={ipoView === 'listed'} className={`border px-4 py-2 text-sm font-semibold transition ${ipoView === 'listed' ? 'border-[#28734d] bg-[#28734d] text-white' : 'border-[#d8d8cc] bg-white text-[#55584f] hover:border-[#28734d]'}`}>
              Listed IPOs ({listedRecords.length})
            </button>
          </div>
          {ipoView === 'listed' && (
            <p className="mt-3 text-xs leading-5 text-[#77796f]">
              Historical listed-IPO GMP coverage is partial. Additional listed history will be added in a future website update.
            </p>
          )}

          <div className="mt-3 overflow-hidden border-y border-[#d8d8cc]">
            <div className="hidden grid-cols-[1.5fr_0.8fr_1fr_1fr] gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f] md:grid">
              <span>IPO company</span><span>Source median / share</span><span>Source comparison</span><span>Last observed / freshness</span>
            </div>
            {loading ? (
              <div className="space-y-4 py-5" aria-label="Loading GMP quotes">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="grid gap-3 border-t border-[#d8d8cc] py-4 md:grid-cols-[1.5fr_0.8fr_1fr_1fr]"><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /><div className="h-5 animate-pulse rounded bg-[#e8e7df]" /></div>)}</div>
            ) : error ? (
              <div className="min-h-48 px-5 py-10 text-center text-sm text-red-700">{error}</div>
            ) : filteredLatest.length ? filteredLatest.map((record) => {
              const isHistoricalView = ipoView === 'listed';
              const displayGmp = isHistoricalView ? record.historicalMedian : record.gmp_value;
              const displayQuotes = isHistoricalView ? record.historicalSourceQuotes : record.sourceQuotes;
              const displayCount = isHistoricalView ? record.historicalSourceCount : record.sourceCount;
              const displayLow = isHistoricalView ? record.historicalLow : record.sourceLow;
              const displayHigh = isHistoricalView ? record.historicalHigh : record.sourceHigh;
              const displayDisagreement = isHistoricalView ? record.historicalDisagreement : record.sourceDisagreement;
              const displayMedian = isHistoricalView ? record.historicalMedian : record.sourceMedian;
              const age = freshness(record.source_recorded_at || record.recorded_at, !!record.source_recorded_at);
              return (
                <article key={record.id} className="grid gap-3 border-t border-[#d8d8cc] py-5 md:grid-cols-[1.5fr_0.8fr_1fr_1fr] md:items-center md:gap-4">
                  <div>
                    {record.slug ? (
                      <Link href={`/ipo/${encodeURIComponent(record.slug)}`} className="font-semibold hover:text-[#28734d]">{record.company_name || 'IPO record'}</Link>
                    ) : <p className="font-semibold">{record.company_name || 'Unlinked IPO'}</p>}
                    {record.price_band && <p className="mt-1 text-xs text-[#77796f]">Issue price band: {record.price_band}</p>}
                    {displayGmp != null && issuePrice(record) != null && (
                      <p className="mt-2 text-xs text-[#686b62]">Indicative GMP-implied price: <strong className="text-[#20251f]">₹{(issuePrice(record)! + Number(displayGmp)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong> · {((Number(displayGmp) / issuePrice(record)!) * 100).toFixed(2)}% vs issue price</p>
                    )}
                    <p className="mt-2 text-[10px] font-bold uppercase tracking-wide text-[#a16b36]">{displayCount === 0 ? 'No source quote yet' : statusLabel(record.data_status)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#77796f] md:hidden">{isHistoricalView ? 'Last recorded GMP' : 'Source median GMP'}</p>
                    <p className="text-xl font-semibold tabular-nums">{displayGmp == null ? 'Not available' : `₹${Number(displayGmp).toLocaleString('en-IN')}`}</p>
                  </div>
                  <div className="text-sm">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#77796f] md:hidden">{isHistoricalView ? 'Historical source observations' : 'Latest source observations'}</p>
                    <p className="mb-1 text-[10px] font-semibold text-[#77796f]">{displayCount} distinct source{displayCount === 1 ? '' : 's'}{displayMedian != null ? ` · Median ₹${displayMedian.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : ''}{displayLow != null && displayHigh != null ? ` · Range ₹${displayLow.toLocaleString('en-IN')}–₹${displayHigh.toLocaleString('en-IN')}` : ''}</p>
                    {displayDisagreement && <p className="mb-2 inline-flex rounded-sm border border-[#d9a56b] bg-[#fff4e5] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#8a541e]">Wide source disagreement · check individual quotes</p>}
                    <div className="space-y-1">
                      {displayQuotes.slice(0, 4).map((quote) => (
                        <p key={quote.id} className="text-xs">
                          {quote.source_url ? <a href={quote.source_url} target="_blank" rel="noopener noreferrer" className="text-[#28734d] underline underline-offset-2">{quote.source || 'Open source'}</a> : quote.source || 'Source not recorded'}
                          <span className="ml-2 font-semibold tabular-nums">{quote.gmp_value == null ? '—' : `₹${Number(quote.gmp_value).toLocaleString('en-IN')}`}</span>
                          <span className="ml-2 text-[10px] text-[#77796f]">{quote.source_recorded_at ? `Source timestamp ${formatDate(quote.source_recorded_at)} · first captured ${formatDate(quote.recorded_at)}` : `First captured ${formatDate(quote.recorded_at)}`} · scanned {formatDate(quote.last_seen_at || null)}</span>
                        </p>
                      ))}
                      {displayQuotes.length > 4 && <p className="text-[10px] text-[#77796f]">+{displayQuotes.length - 4} more sources in history</p>}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[#686b62]">{record.source_recorded_at ? `Source timestamp ${formatDate(record.source_recorded_at)}` : `First captured ${formatDate(record.recorded_at)}`}</p><p className="mt-1 text-[10px] text-[#77796f]">Last scanned {formatDate(record.last_seen_at || null)}</p>
                    <p className={`mt-1 text-[10px] font-semibold ${age.stale ? 'text-[#a16b36]' : 'text-[#28734d]'}`}>{age.label}</p>
                  </div>
                </article>
              );
            }) : (
              <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                <div className="text-3xl text-[#28734d]">↗</div>
                <h3 className="mt-4 text-xl font-semibold">{search ? 'No matching IPO found.' : ipoView === 'listed' ? 'No listed IPO GMP history is stored yet.' : 'No current or upcoming IPO GMP quotes are stored yet.'}</h3>
                <p className="mt-3 max-w-lg text-sm leading-6 text-[#77796f]">
                  {search ? 'Try another company name.' : ipoView === 'listed' ? 'Listed IPO observations will appear here when source records are available.' : 'Automatic source collection and administrator entries populate this tracker when matching GMP observations are available. No GMP values are invented.'}
                </p>
                {!search && <p className="mt-4 text-[10px] font-bold uppercase tracking-[1.5px] text-[#a16b36]">Awaiting sourced entries</p>}
              </div>
            )}
          </div>
        </section>

        <section className="mt-10 border border-[#deded4] bg-white/60">
          <button
            type="button"
            onClick={() => setShowHistory((value) => !value)}
            className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6"
          >
            <span>
              <span className="block text-lg font-semibold">GMP observation history</span>
              <span className="mt-1 block text-xs text-[#77796f]">Latest {historyRecords.length} source observations · older records load only when requested</span>
            </span>
            <span className="text-sm font-semibold text-[#28734d]">{showHistory ? 'Hide history −' : 'View history +'}</span>
          </button>
          {showHistory && (
            <div className="border-t border-[#deded4]">
              {historyRecords.length ? (
                <>
                  <div className="space-y-3 p-4 md:hidden">
                    {historyRecords.map((record) => (
                      <article key={record.id} className="rounded-xl border border-[#e5e4dc] bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 break-words text-sm font-semibold text-[#20392b]">{record.company_name || 'Unlinked IPO'}</p>
                          <p className="shrink-0 text-sm font-bold tabular-nums text-[#28734d]">{record.gmp_value == null ? '—' : `₹${Number(record.gmp_value).toLocaleString('en-IN')}`}</p>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                          <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Source</p><p className="mt-1 break-words">{record.source_url ? <a href={record.source_url} target="_blank" rel="noopener noreferrer" className="text-[#28734d] underline">{record.source || 'Source'}</a> : record.source || '—'}</p></div>
                          <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Status</p><p className="mt-1">{statusLabel(record.data_status)}</p></div>
                          <div className="col-span-2"><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Recorded</p><p className="mt-1 text-[#686b62]">{formatDate(record.source_recorded_at || record.recorded_at)}</p></div>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-[#f0efe8] text-[10px] uppercase tracking-wider text-[#77796f]">
                    <tr><th className="px-5 py-3">IPO</th><th className="px-5 py-3">GMP / share</th><th className="px-5 py-3">Source</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Source timestamp / first captured</th></tr>
                  </thead>
                  <tbody>
                    {historyRecords.map((record) => (
                      <tr key={record.id} className="border-t border-[#e5e4dc]">
                        <td className="px-5 py-3 font-medium">{record.company_name || 'Unlinked IPO'}</td>
                        <td className="px-5 py-3 tabular-nums">{record.gmp_value == null ? '—' : `₹${Number(record.gmp_value).toLocaleString('en-IN')}`}</td>
                        <td className="px-5 py-3">{record.source_url ? <a href={record.source_url} target="_blank" rel="noopener noreferrer" className="text-[#28734d] underline">{record.source || 'Source'}</a> : record.source || '—'}</td>
                        <td className="px-5 py-3">{statusLabel(record.data_status)}</td>
                        <td className="px-5 py-3 text-xs text-[#686b62]">{formatDate(record.source_recorded_at || record.recorded_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                  </div>
                </>
              ) : <p className="px-5 py-8 text-sm text-[#77796f]">No historical observations are available yet.</p>}
              {historyError && <p role="alert" className="px-5 pt-4 text-sm text-red-700">{historyError}</p>}
              {historyHasMore && (
                <div className="flex justify-center border-t border-[#e5e4dc] px-5 py-5">
                  <button type="button" onClick={() => void loadMoreHistory()} disabled={historyLoading} className="rounded-full border border-[#28734d] px-6 py-3 text-sm font-semibold text-[#28734d] hover:bg-[#edf3ed] disabled:opacity-50">
                    {historyLoading ? 'Loading observations…' : 'Load more observations'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="mt-12 border-l-2 border-[#a16b36] bg-[#efede5] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#a16b36]">Important market note</p>
          <h3 className="mt-3 text-lg font-semibold">GMP is unofficial and may be unreliable.</h3>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-[#686b62]">
            Grey-market premium figures are informal, unregulated indications that may vary by source and time. They are not exchange-traded prices, verified transactions, guaranteed listing gains or reliable predictions. Any GMP-implied price and percentage are simple arithmetic using the recorded GMP and issue price; they are not forecasts or expected returns. Values shown here are historical source-attributed observations, not live quotes or investment advice. Always verify information independently and do not make an investment decision based on GMP alone.
          </p>
        </div>
      </section>
    </main>
  );
}
