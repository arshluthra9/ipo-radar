'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Preview = {
  mode?: string;
  source_records_detected?: number;
  eligible_final_equity_snapshots?: number;
  excluded_records?: number;
  batch_size?: number;
  estimated_batches?: number;
  fetched_at?: string;
  warning?: string;
  error?: string;
  message?: string;
};

type BackfillStatus = {
  ipo_snapshots_saved?: number;
  rows_saved?: number;
  data_status?: string;
  error?: string;
};

type BatchResult = {
  processed?: number;
  ipo_snapshots_saved?: number;
  rows_saved?: number;
  skipped?: number;
  next_offset?: number;
  total?: number;
  done?: boolean;
  skip_reasons?: Record<string, number>;
  error?: string;
  message?: string;
};

export default function SubscriptionImportPage() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [savedStatus, setSavedStatus] = useState<BackfillStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ processed: 0, total: 0, saved: 0, rows: 0, skipped: 0 });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [finished, setFinished] = useState(false);

  async function callFunction(body: Record<string, unknown>) {
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-subscription-backfill', { body });
    if (invokeError) throw new Error(invokeError.message || 'Could not contact the subscription importer.');
    if (data?.error) throw new Error(data.message || data.error);
    return data;
  }

  useEffect(() => {
    let active = true;
    async function loadSavedStatus() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        const result = await callFunction({ action: 'status' });
        if (active) setSavedStatus(result as BackfillStatus);
      } catch {
        // The page remains usable if status retrieval is temporarily unavailable.
      }
    }
    loadSavedStatus();
    return () => { active = false; };
  }, []);

  async function runPreview() {
    setLoading(true);
    setError('');
    setNotice('');
    setPreview(null);
    setProgress({ processed: 0, total: 0, saved: 0, rows: 0, skipped: 0 });
    try {
      setPreview(await callFunction({ action: 'preview' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    } finally {
      setLoading(false);
    }
  }

  async function confirmImport() {
    if (!preview?.eligible_final_equity_snapshots) return;
    const total = preview.eligible_final_equity_snapshots;
    setImporting(true);
    setError('');
    setNotice('');
    setFinished(false);
    setProgress({ processed: 0, total, saved: 0, rows: 0, skipped: 0 });
    try {
      let offset = 0;
      let saved = 0;
      let rows = 0;
      let skipped = 0;
      while (offset < total) {
        const batch: BatchResult = await callFunction({
          action: 'import',
          offset,
          batch_size: 8,
          expected_total: total,
        });
        const processedThisBatch = batch.processed ?? 0;
        offset = batch.next_offset ?? offset + processedThisBatch;
        saved += batch.ipo_snapshots_saved ?? 0;
        rows += batch.rows_saved ?? 0;
        skipped += batch.skipped ?? 0;
        const completed = Math.min(offset, total);
        setProgress({ processed: completed, total, saved, rows, skipped });
        if (completed >= total || batch.done) {
          setFinished(true);
          setNotice(`Backfill finished. ${saved} IPO snapshots saved as ${rows} category rows; ${skipped} records skipped. All imported data remains unverified.`);
          break;
        }
        if (!processedThisBatch) throw new Error('Importer made no progress. Stop and run preview again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import stopped.');
    } finally {
      setImporting(false);
    }
  }

  const percent = progress.total ? Math.round((progress.processed / progress.total) * 100) : 0;
  const importComplete = finished || (progress.total > 0 && progress.processed >= progress.total);

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Admin</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / Data operations</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Subscription Backfill<span className="text-[#28734d]">.</span></h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#686b62]">
          Review candidate Mainboard and SME subscription snapshots from the source manifest. The importer checks each individual IPO detail for a final snapshot and an existing IPO master match before saving category-wise values with the original source timestamp.
        </p>

        <section className="mt-8 border border-[#deded4] bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold">Before importing</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#686b62]">
            <li>This is a one-time backfill attempt, not day-by-day bidding history. The manifest preview is a candidate count: each IPO&apos;s detail is checked during import to confirm final status and supported basis.</li>
            <li>Only detail records confirmed as final with an exact or lower-bound basis are saved; non-final or invalid records are skipped.</li>
            <li>Only records matching an existing IPO master row by symbol or slug are saved. Unmatched records are skipped; no new IPO master rows are created.</li>
            <li>Values are stored as unverified secondary-source data. GMP and listing gains are not imported.</li>
            <li>Re-running the import is safe: the source timestamp and unique snapshot key prevent duplicate rows.</li>
          </ul>
          <button type="button" onClick={runPreview} disabled={loading || importing} className="mt-6 rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205c3d] disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Checking source manifest…' : 'Preview available snapshots'}
          </button>
        </section>

        {savedStatus && (savedStatus.ipo_snapshots_saved ?? 0) > 0 && (
          <section className="mt-6 border border-[#b8d8c3] bg-[#edf6ef] p-5 text-[#205c3d]">
            <p className="text-xs font-bold uppercase tracking-[1.5px]">Previously saved backfill data</p>
            <h2 className="mt-2 text-xl font-semibold">Your import is safely stored.</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div><p className="text-xs opacity-80">IPO snapshots saved</p><p className="mt-1 text-3xl font-semibold">{(savedStatus.ipo_snapshots_saved ?? 0).toLocaleString('en-IN')}</p></div>
              <div><p className="text-xs opacity-80">Category rows saved</p><p className="mt-1 text-3xl font-semibold">{(savedStatus.rows_saved ?? 0).toLocaleString('en-IN')}</p></div>
              <div><p className="text-xs opacity-80">Data status</p><p className="mt-2 text-lg font-semibold">Unverified</p></div>
            </div>
            <p className="mt-3 text-sm leading-6">This summary is loaded from Supabase each time this page opens. Do not run the import again just to see the summary.</p>
          </section>
        )}

        {error && <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mt-6 border border-[#b8d8c3] bg-[#edf6ef] p-4 text-sm leading-6 text-[#205c3d]">{notice}</div>}

        {preview && (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="border border-[#deded4] bg-white p-5"><p className="text-xs uppercase tracking-wider text-[#77796f]">Source records</p><p className="mt-2 text-3xl font-semibold">{preview.source_records_detected ?? '—'}</p></div>
              <div className="border border-[#deded4] bg-white p-5"><p className="text-xs uppercase tracking-wider text-[#77796f]">Candidate snapshots (detail check pending)</p><p className="mt-2 text-3xl font-semibold">{preview.eligible_final_equity_snapshots ?? '—'}</p></div>
              <div className="border border-[#deded4] bg-white p-5"><p className="text-xs uppercase tracking-wider text-[#77796f]">Estimated batches</p><p className="mt-2 text-3xl font-semibold">{preview.estimated_batches ?? '—'}</p></div>
            </section>
            <div className="mt-6 border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">{preview.warning}</div>
            {preview.eligible_final_equity_snapshots ? (
              <button type="button" onClick={confirmImport} disabled={importing || loading || importComplete} className="mt-6 rounded-lg bg-[#20251f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#343b33] disabled:cursor-not-allowed disabled:opacity-50">
                {importComplete ? 'Import completed' : importing ? 'Importing batches…' : 'Confirm & import final snapshots'}
              </button>
            ) : <p className="mt-6 text-sm text-[#686b62]">No candidate snapshots were found. Nothing has been imported.</p>}
          </>
        )}

        {(importing || progress.processed > 0) && (
          <section className="mt-6 border border-[#deded4] bg-white p-5">
            <div className="flex items-center justify-between text-sm"><strong>{importComplete ? 'Import completed' : importing ? 'Import in progress' : 'Import stopped'}</strong><span>{progress.processed.toLocaleString('en-IN')} / {progress.total.toLocaleString('en-IN')}</span></div>
            <div className="mt-3 h-2 overflow-hidden bg-[#e8e8df]"><div className="h-full bg-[#28734d] transition-all" style={{ width: `${percent}%` }} /></div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <div><p className="text-xs text-[#77796f]">IPO snapshots saved</p><p className="mt-1 text-xl font-semibold">{progress.saved.toLocaleString('en-IN')}</p></div>
              <div><p className="text-xs text-[#77796f]">Category rows saved</p><p className="mt-1 text-xl font-semibold">{progress.rows.toLocaleString('en-IN')}</p></div>
              <div><p className="text-xs text-[#77796f]">Skipped</p><p className="mt-1 text-xl font-semibold">{progress.skipped.toLocaleString('en-IN')}</p></div>
            </div>
            {importComplete && !importing && (
              <div role="status" className="mt-5 border border-[#b8d8c3] bg-[#edf6ef] p-4 text-sm leading-6 text-[#205c3d]">
                <p className="font-semibold">Backfill completed successfully.</p>
                <p className="mt-1">{progress.saved.toLocaleString('en-IN')} IPO snapshots saved as {progress.rows.toLocaleString('en-IN')} category rows. {progress.skipped.toLocaleString('en-IN')} candidate records skipped after detail checks.</p>
                <p className="mt-1">All imported data remains unverified secondary-source data. No GMP or listing gains were imported.</p>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
