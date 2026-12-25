'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Preview = {
  source_records_detected: number;
  eligible_equity_ipos: number;
  excluded_non_equity_or_incomplete: number;
  estimated_batches: number;
  warning: string;
};
type TheIpoListPreview = { source_records: number; exact_matches: number; records_with_fillable_fields: number; ambiguous_matches: number; unmatched_records: number; warning: string; };
type TheIpoListBatch = { processed: number; updated: number; skipped: number; next_offset: number; total_matches: number; done: boolean; };
type Batch = {
  processed: number;
  inserted: number;
  skipped_existing: number;
  next_offset: number;
  total: number;
  done: boolean;
};

export default function BulkImportPage() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ processed: 0, inserted: 0, skipped: 0, total: 0 });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [theListPreview, setTheListPreview] = useState<TheIpoListPreview | null>(null);
  const [theListLoading, setTheListLoading] = useState(false);
  const [theListRunning, setTheListRunning] = useState(false);
  const [theListProgress, setTheListProgress] = useState({ processed: 0, updated: 0, skipped: 0, total: 0 });
  const [theListMessage, setTheListMessage] = useState('');
  const [theListError, setTheListError] = useState('');

  async function call(action: 'preview' | 'import', offset = 0, expectedTotal?: number) {
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-bulk-master-import', {
      body: { action, offset, batch_size: 100, expected_total: expectedTotal },
    });
    if (invokeError) throw new Error(invokeError.message || 'Could not contact the importer.');
    if (data?.error) throw new Error(data.message || data.error);
    return data;
  }

  async function loadPreview() {
    setLoading(true);
    setError('');
    setMessage('');
    setPreview(null);
    try {
      setPreview(await call('preview'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Preview failed.');
    } finally {
      setLoading(false);
    }
  }

  async function startImport() {
    if (!preview) return;
    setRunning(true);
    setError('');
    setMessage('');
    setProgress({ processed: 0, inserted: 0, skipped: 0, total: preview.eligible_equity_ipos });
    let offset = 0;
    let insertedTotal = 0;
    let skippedTotal = 0;
    let processedTotal = 0;
    try {
      while (offset < preview.eligible_equity_ipos) {
        const batch = await call('import', offset, preview.eligible_equity_ipos) as Batch;
        if (!batch.processed && !batch.done) throw new Error('Importer returned an empty batch before completion.');
        offset = batch.next_offset;
        insertedTotal += batch.inserted;
        skippedTotal += batch.skipped_existing;
        processedTotal += batch.processed;
        setProgress({ processed: processedTotal, inserted: insertedTotal, skipped: skippedTotal, total: preview.eligible_equity_ipos });
        if (batch.done) break;
      }
      setMessage('Bulk import finished. ' + insertedTotal + ' new IPO records added; ' + skippedTotal + ' existing records safely skipped. All imported records remain unverified.');
      setPreview(null);
    } catch (e) {
      setError((e instanceof Error ? e.message : 'Import stopped.') + ' You can run preview and retry; existing records will be skipped safely.');
    } finally {
      setRunning(false);
    }
  }

  async function callTheIpoList(action: 'preview' | 'import', offset = 0) {
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-theipolist-enrichment', {
      body: { action, offset, batch_size: 100 },
    });
    if (invokeError) throw new Error(invokeError.message || 'Could not contact The IPO List importer.');
    if (data?.error) throw new Error(data.message || data.error);
    return data;
  }

  async function previewTheIpoList() {
    setTheListLoading(true); setTheListError(''); setTheListMessage(''); setTheListPreview(null);
    try { setTheListPreview(await callTheIpoList('preview')); }
    catch (e) { setTheListError(e instanceof Error ? e.message : 'Preview failed.'); }
    finally { setTheListLoading(false); }
  }

  async function importTheIpoList() {
    if (!theListPreview) return;
    setTheListRunning(true); setTheListError(''); setTheListMessage('');
    let offset = 0, processed = 0, updated = 0, skipped = 0;
    setTheListProgress({ processed: 0, updated: 0, skipped: 0, total: theListPreview.exact_matches });
    try {
      while (offset < theListPreview.exact_matches) {
        const batch = await callTheIpoList('import', offset) as TheIpoListBatch;
        if (!batch.processed && !batch.done) throw new Error('Importer returned an empty batch before completion.');
        offset = batch.next_offset; processed += batch.processed; updated += batch.updated; skipped += batch.skipped;
        setTheListProgress({ processed, updated, skipped, total: theListPreview.exact_matches });
        if (batch.done) break;
      }
      setTheListMessage(`Enrichment finished: ${updated} records updated, ${skipped} unchanged. Existing values were preserved; all data remains unverified.`);
      setTheListPreview(null);
    } catch (e) { setTheListError((e instanceof Error ? e.message : 'Import stopped.') + ' Preview and retry is safe; existing non-empty fields are preserved.'); }
    finally { setTheListRunning(false); }
  }

  const percent = progress.total ? Math.round((progress.processed / progress.total) * 100) : 0;

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin/sources" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Source Preview</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / Data operations</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Bulk IPO Import<span className="text-[#28734d]">.</span></h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#686b62]">Import the IPO master index in small batches. This is a one-click, resumable process—not a manual company-by-company task.</p>

        <section className="mt-8 border border-[#deded4] bg-white p-6 sm:p-8">
          <h2 className="text-lg font-semibold">What will be imported?</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[#55594f]">
            <li>Indian mainboard and SME IPO master records from the source index.</li>
            <li>Company name, slug, symbol when available, board, issue stage, price band and published dates.</li>
            <li>New records are labelled unverified and attributed to the secondary source.</li>
          </ul>
          <div className="mt-5 border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            Existing IPO records are never overwritten. Debt/NCD issues, financials, subscription data, GMP, issue size, lot size and listing gains are excluded from this import. Missing fields stay blank.
          </div>
          <button type="button" onClick={loadPreview} disabled={loading || running} className="mt-6 rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
            {loading ? 'Checking source…' : 'Preview bulk import'}
          </button>
        </section>

        <section className="mt-8 border border-[#deded4] bg-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Complementary dataset</p>
          <h2 className="mt-2 text-xl font-semibold">The IPO List — missing-field enrichment</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[#686b62]">Matches this dataset against existing India IPO records using exact symbol, slug or normalized company-name matches. It fills NULL fields only, including lot size and published dates. It does not create new IPO records, overwrite existing values or mark anything verified.</p>
          <p className="mt-3 text-xs text-[#686b62]">Source attribution: <a className="underline" href="https://theipolist.in/ipo-data" target="_blank" rel="noreferrer">The IPO List (theipolist.in)</a>.</p>
          <button type="button" onClick={previewTheIpoList} disabled={theListLoading || theListRunning} className="mt-5 rounded-lg border border-[#28734d] px-5 py-3 text-sm font-semibold text-[#28734d] disabled:opacity-50">{theListLoading ? 'Checking dataset…' : 'Preview missing-field enrichment'}</button>
          {theListError && <p role="alert" className="mt-4 text-sm text-red-700">{theListError}</p>}
          {theListMessage && <p role="status" className="mt-4 text-sm text-[#205c3d]">{theListMessage}</p>}
          {theListPreview && <div className="mt-5 border-t border-[#deded4] pt-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <div><p className="text-xs text-[#77796f]">Source records</p><p className="mt-1 text-2xl font-semibold">{theListPreview.source_records}</p></div>
              <div><p className="text-xs text-[#77796f]">Exact matches</p><p className="mt-1 text-2xl font-semibold">{theListPreview.exact_matches}</p></div>
              <div><p className="text-xs text-[#77796f]">With fields to fill</p><p className="mt-1 text-2xl font-semibold">{theListPreview.records_with_fillable_fields}</p></div>
              <div><p className="text-xs text-[#77796f]">Ambiguous matches</p><p className="mt-1 text-2xl font-semibold">{theListPreview.ambiguous_matches}</p></div>
            </div>
            <p className="mt-3 text-sm text-[#686b62]">Unmatched: {theListPreview.unmatched_records}. Ambiguous matches are excluded automatically.</p>
            <p className="mt-2 text-xs leading-5 text-[#686b62]">{theListPreview.warning}</p>
            <button type="button" onClick={importTheIpoList} disabled={theListRunning || !theListPreview.records_with_fillable_fields} className="mt-5 rounded-lg bg-[#20251f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{theListRunning ? 'Enriching in batches…' : 'Fill missing fields in exact matches'}</button>
          </div>}
          {(theListRunning || theListProgress.processed > 0) && <div className="mt-5 text-sm">Processed {theListProgress.processed} / {theListProgress.total} matched records · Updated {theListProgress.updated} · Unchanged {theListProgress.skipped}</div>}
        </section>

        {error && <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {message && <div role="status" className="mt-6 border border-[#b8d8c3] bg-[#edf6ef] p-4 text-sm leading-6 text-[#205c3d]">{message}</div>}

        {preview && (
          <section className="mt-6 border border-[#deded4] bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold">Import preview</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="border border-[#deded4] p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Source records</p><p className="mt-2 text-3xl font-semibold">{preview.source_records_detected.toLocaleString('en-IN')}</p></div>
              <div className="border border-[#deded4] p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Eligible equity IPOs</p><p className="mt-2 text-3xl font-semibold">{preview.eligible_equity_ipos.toLocaleString('en-IN')}</p></div>
              <div className="border border-[#deded4] p-4"><p className="text-xs uppercase tracking-wide text-[#77796f]">Batches</p><p className="mt-2 text-3xl font-semibold">{preview.estimated_batches}</p></div>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#686b62]">{preview.warning}</p>
            <button type="button" onClick={startImport} disabled={running} className="mt-6 rounded-lg bg-[#20251f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {running ? 'Importing batches…' : 'Confirm & import all eligible IPOs'}
            </button>
          </section>
        )}

        {(running || progress.processed > 0) && (
          <section className="mt-6 border border-[#deded4] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">Import progress</h2>
              <span className="text-sm tabular-nums">{progress.processed.toLocaleString('en-IN')} / {progress.total.toLocaleString('en-IN')}</span>
            </div>
            <div className="mt-4 h-3 overflow-hidden bg-[#e8e8df]"><div className="h-full bg-[#28734d] transition-all" style={{ width: percent + '%' }} /></div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <p>Processed: <strong>{progress.processed}</strong></p>
              <p>New records: <strong>{progress.inserted}</strong></p>
              <p>Existing skipped: <strong>{progress.skipped}</strong></p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}