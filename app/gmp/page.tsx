'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type GMPRecord = {
  id: string;
  ipo_id: string | null;
  gmp_value: number | null;
  source: string | null;
  source_url: string | null;
  recorded_at: string | null;
  data_status: string | null;
  company_name?: string;
  slug?: string | null;
  price_band?: string | null;
};

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN');
}

export default function GMPPage() {
  const [records, setRecords] = useState<GMPRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadGMP() {
      setLoading(true);
      setError('');
      const { data, error: gmpError } = await supabase
        .from('ipo_gmp')
        .select('id, ipo_id, gmp_value, source, source_url, recorded_at, data_status')
        .order('recorded_at', { ascending: false })
        .limit(200);
      if (gmpError) {
        if (!cancelled) {
          setError('GMP records could not be loaded right now.');
          setRecords([]);
          setLoading(false);
        }
        return;
      }
      const ids = Array.from(new Set((data || []).map((row) => row.ipo_id).filter((id): id is string => !!id)));
      let companies: { id: string; company_name: string; slug: string | null; price_band: string | null }[] = [];
      if (ids.length) {
        const { data: ipoRows, error: ipoError } = await supabase
          .from('ipos')
          .select('id, company_name, slug, price_band')
          .in('id', ids)
          .eq('is_duplicate', false);
        if (ipoError) {
          if (!cancelled) {
            setError('GMP quotes loaded, but their IPO names could not be matched.');
            setRecords([]);
            setLoading(false);
          }
          return;
        }
        companies = ipoRows || [];
      }
      if (!cancelled) {
        const byId = new Map(companies.map((ipo) => [ipo.id, ipo]));
        setRecords((data || []).map((row) => ({
          ...row,
          ...(row.ipo_id && byId.has(row.ipo_id) ? byId.get(row.ipo_id) : {}),
        })) as GMPRecord[]);
        setLoading(false);
      }
    }
    loadGMP();
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Research desk / Grey market</p>
        <div className="mt-7 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">GMP Tracker<span className="text-[#28734d]">.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Review source-attributed, timestamped grey-market indications for Indian IPOs when available.
            </p>
          </div>
          <div className="border-l-2 border-[#28734d] pl-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Stored quote records</p>
            <p className="mt-2 text-2xl font-semibold">{loading ? 'Loading…' : records.length}</p>
          </div>
        </div>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Market intelligence</p>
              <h2 className="mt-2 text-2xl font-semibold">Indian IPO GMP</h2>
            </div>
            <span className="border border-[#deded4] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#77796f]">Unofficial data only</span>
          </div>
          <div className="mt-7 overflow-x-auto border-y border-[#d8d8cc]">
            <div className="grid min-w-[720px] grid-cols-4 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f]">
              <span>Company</span><span>GMP per share</span><span>Source</span><span>Recorded</span>
            </div>
            {loading ? (
              <div className="flex min-h-56 min-w-[720px] items-center justify-center border-t border-[#d8d8cc] text-sm text-[#77796f]">Loading stored GMP records…</div>
            ) : error ? (
              <div className="min-h-56 min-w-[720px] border-t border-[#d8d8cc] px-5 py-10 text-center text-sm text-red-700">{error}</div>
            ) : records.length ? records.map((record) => (
              <div key={record.id} className="grid min-w-[720px] grid-cols-4 gap-4 border-t border-[#d8d8cc] py-5 text-sm">
                <div>
                  {record.slug ? <a href={`/ipo/${encodeURIComponent(record.slug)}`} className="font-semibold hover:text-[#28734d]">{record.company_name || 'IPO record'}</a> : <p className="font-semibold">{record.company_name || 'IPO record'}</p>}
                  {record.price_band && <p className="mt-1 text-xs text-[#77796f]">Price band: {record.price_band}</p>}
                  <p className="mt-1 text-[10px] uppercase tracking-wide text-[#a16b36]">{record.data_status || 'unofficial'}</p>
                </div>
                <span className="font-semibold">{record.gmp_value == null ? 'Not available' : `₹${Number(record.gmp_value).toLocaleString('en-IN')}`}</span>
                <span>{record.source_url ? <a href={record.source_url} target="_blank" rel="noopener noreferrer" className="text-[#28734d] underline">{record.source || 'Open source'}</a> : record.source || 'Source not recorded'}</span>
                <span className="text-xs text-[#686b62]">{formatDate(record.recorded_at)}</span>
              </div>
            )) : (
              <div className="flex min-h-64 min-w-[720px] flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
                <div className="text-3xl text-[#28734d]">↗</div>
                <h3 className="mt-4 text-xl font-semibold">No GMP quotes are stored yet.</h3>
                <p className="mt-3 max-w-md text-sm leading-6 text-[#77796f]">The tracker is connected to the database. It will display quotes only after an administrator adds a source and timestamp. No GMP values are being invented.</p>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[1.5px] text-[#a16b36]">Awaiting sourced entries</p>
              </div>
            )}
          </div>
        </section>

        <div className="mt-12 border-l-2 border-[#a16b36] bg-[#efede5] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#a16b36]">Important market note</p>
          <h3 className="mt-3 text-lg font-semibold">GMP is unofficial. Treat it carefully.</h3>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-[#686b62]">
            Grey-market premiums are based on unofficial transactions and sentiment. They are not exchange-traded prices, guaranteed listing gains or reliable predictions. Actual listing performance can be very different. GMP information must never be treated as investment advice.
          </p>
        </div>
      </section>
    </main>
  );
}
