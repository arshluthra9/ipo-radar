'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  market: string | null;
  ipo_type: string | null;
  status: string | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
};

type FinancialDoc = {
  id: string;
  financial_year: string;
  document_type: string | null;
  source_name: string | null;
  source_url: string | null;
  data_status: string | null;
};

const nseAdsUrl = 'https://www.nseindia.in/companies-listing/corporate-public-issue-advertisements';
const nseOfferDocsUrl = 'https://www.nseindia.in/static/products-services/public-offer-documents';
const sebiFilingsUrl = 'https://www.sebi.gov.in/filings/public-issues.html';

export default function OfferDocumentMatchPage() {
  const [query, setQuery] = useState('');
  const [records, setRecords] = useState<IPO[]>([]);
  const [selected, setSelected] = useState<IPO | null>(null);
  const [documents, setDocuments] = useState<FinancialDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [discoveryPages, setDiscoveryPages] = useState('2');
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<any>(null);
  const [discoveryError, setDiscoveryError] = useState('');
  const [savedFilings, setSavedFilings] = useState<any[]>([]);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfResult, setPdfResult] = useState<any>(null);
  const [pdfError, setPdfError] = useState('');
  const [pageStart, setPageStart] = useState('1');
  const [pageEnd, setPageEnd] = useState('5');
  const [parseResult, setParseResult] = useState<any>(null);
  const [parseError, setParseError] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkResult, setBulkResult] = useState<any>(null);
  const [bulkError, setBulkError] = useState('');

  async function loadSavedFilings() {
    setPdfBusy(true); setPdfError('');
    const { data, error } = await supabase.from('ipo_financial_documents').select('id,issuer_name,symbol,document_type,filing_date,document_status,extraction_status,pdf_page_count,pdf_url,extraction_payload,review_notes,extraction_error').order('filing_date', { ascending: false }).limit(100);
    if (error) setPdfError(error.message); else setSavedFilings(data || []);
    setPdfBusy(false);
  }

  async function runPdfAction(action: 'inspect' | 'extract', documentId: string) {
    setPdfBusy(true); setPdfError(''); setPdfResult(null);
    const body: any = { action, document_id: documentId };
    if (action === 'extract') { body.start_page = Number(pageStart); body.end_page = Number(pageEnd); }
    const { data, error } = await supabase.functions.invoke('ipo-financial-pdf-extract', { body });
    if (error) setPdfError(error.message || 'PDF extraction request failed.');
    else if (data?.error) setPdfError(data.message || data.error);
    else { setPdfResult(data); await loadSavedFilings(); }
    setPdfBusy(false);
  }

  async function runBulkFinancialProcess() {
    setBulkBusy(true); setBulkError(''); setBulkResult({ processed: 0, progress: 'Starting resumable scan…', results: [] });
    let completedCalls = 0;
    let finished = false;
    const summaries: any[] = [];
    try {
      while (completedCalls < 40 && !finished) {
        const { data, error } = await supabase.functions.invoke('ipo-financial-bulk-process', { body: { action: 'process' } });
        if (error) throw new Error(error.message || 'Bulk PDF processing failed.');
        if (data?.error) throw new Error(data.message || data.error);
        completedCalls += 1;
        if (data?.action === 'queue_complete') {
          finished = true;
          setBulkResult({ processed: summaries.length, results: summaries, note: data.message, progress: 'Queue complete.' });
          break;
        }
        if (data?.status === 'failed') throw new Error(data.message || 'A filing PDF could not be processed.');
        if (data?.status === 'scanning') {
          setBulkResult({ processed: summaries.length + 1, results: summaries, progress: data.issuer_name + ': scanned through page ' + data.pages_scanned + ' of ' + data.page_count + '…', note: 'Manual admin scan uses 5-page chunks; the scheduled background worker uses 10-page chunks every 2 minutes.' });
        } else if (data?.done) {
          summaries.push(data);
          setBulkResult({ processed: summaries.length, results: summaries, progress: data.issuer_name + ': PDF scan complete.', note: 'Moving to the next saved filing automatically.' });
        }
        if (data?.action !== 'chunk_complete') throw new Error('Unexpected bulk worker response.');
      }
      if (!finished && completedCalls >= 40) {
        setBulkResult({ processed: summaries.length, results: summaries, progress: 'Batch paused safely after 40 chunks.', note: 'Click the button again to resume from the saved page position; no pages will be rescanned unnecessarily.' });
      }
      await loadSavedFilings();
    } catch (e) {
      setBulkError(e instanceof Error ? e.message : 'Bulk PDF processing failed.');
      await loadSavedFilings();
    } finally {
      setBulkBusy(false);
    }
  }

  async function runFinancialParse(documentId: string) {
    setPdfBusy(true); setParseError(''); setParseResult(null);
    const { data, error } = await supabase.functions.invoke('ipo-financial-table-parse', { body: { document_id: documentId } });
    if (error) setParseError(error.message || 'Financial table parsing failed.');
    else if (data?.error) setParseError(data.message || data.error);
    else { setParseResult(data); await loadSavedFilings(); }
    setPdfBusy(false);
  }

  async function runDiscovery(action: 'preview' | 'import') {
    setDiscoveryLoading(true);
    setDiscoveryError('');
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-financial-document-discovery', {
      body: { action, pages: Number(discoveryPages), search: '' },
    });
    if (invokeError) {
      setDiscoveryError(invokeError.message || 'SEBI discovery request failed.');
      setDiscoveryResult(null);
    } else if (data?.error) {
      setDiscoveryError(data.message || data.error);
      setDiscoveryResult(data);
    } else {
      setDiscoveryResult(data);
    }
    setDiscoveryLoading(false);
  }

  async function searchIPOs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (term.length < 2) {
      setError('Enter at least 2 characters of the issuer name or symbol.');
      return;
    }
    setLoading(true);
    setError('');
    setSearched(true);
    setSelected(null);
    setDocuments([]);
    const { data, error: searchError } = await supabase
      .from('ipos')
      .select('id,company_name,slug,symbol,market,ipo_type,status,open_date,close_date,listing_date')
      .or(`company_name.ilike.%${term}%,symbol.ilike.%${term}%`)
      .order('company_name', { ascending: true })
      .limit(50);
    if (searchError) {
      setError(searchError.message);
      setRecords([]);
    } else {
      setRecords((data || []) as IPO[]);
      if (!data?.length) setError('No matching IPO master record found. Try a shorter issuer name.');
    }
    setLoading(false);
  }

  async function selectIPO(ipo: IPO) {
    setSelected(ipo);
    setError('');
    const { data, error: docsError } = await supabase
      .from('ipo_financials')
      .select('id,financial_year,document_type,source_name,source_url,data_status')
      .eq('ipo_id', ipo.id)
      .order('financial_year', { ascending: false });
    if (docsError) {
      setError('Could not load linked financial source records: ' + docsError.message);
      setDocuments([]);
    } else {
      setDocuments((data || []) as FinancialDoc[]);
    }
  }

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Admin</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / Official filings</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Offer document match<span className="text-[#28734d]">.</span></h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#686b62]">
          Discover official SEBI RHP and final prospectus filings in batches, match them against the IPO master database, and queue documents for automated bulk extraction.
        </p>

        <section className="mt-8 border border-[#deded4] bg-white p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Bulk discovery engine · Phase 1</p>
          <h2 className="mt-2 text-2xl font-semibold">Scan SEBI filings in batches</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#686b62]">Searches the regulator&apos;s public issue filing index, filters for final RHP / Prospectus entries, and matches issuer names to the 3,349 IPO master records. Preview does not write to the database.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="w-full sm:max-w-xs">
              <span className="text-xs font-bold uppercase tracking-wide text-[#77796f]">Filing pages to scan (25 entries per page)</span>
              <select value={discoveryPages} onChange={(e) => setDiscoveryPages(e.target.value)} className="mt-2 w-full border border-[#d5d5ca] bg-white px-3 py-3 text-sm">
                <option value="1">1 page · up to 25 entries</option>
                <option value="2">2 pages · up to 50 entries</option>
                <option value="5">5 pages · up to 125 entries</option>
                <option value="10">10 pages · up to 250 entries</option>
              </select>
            </label>
            <button type="button" disabled={discoveryLoading} onClick={() => runDiscovery('preview')} className="bg-[#28734d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{discoveryLoading ? 'Scanning…' : 'Preview SEBI batch'}</button>
            <button type="button" disabled={discoveryLoading || !discoveryResult?.records?.length} onClick={() => runDiscovery('import')} className="border border-[#28734d] px-5 py-3 text-sm font-semibold text-[#28734d] disabled:opacity-40">Import matched filings</button>
          </div>
          {discoveryError && <p role="alert" className="mt-4 text-sm text-red-700">{discoveryError}</p>}
          {discoveryResult && (
            <div className="mt-5 border-t border-[#e8e8df] pt-5">
              {discoveryResult.action === 'import_complete' ? (
                <div className="grid gap-3 sm:grid-cols-4">
                  <div><strong className="block text-2xl">{discoveryResult.filings_found}</strong><span className="text-xs text-[#77796f]">Filings found</span></div>
                  <div><strong className="block text-2xl">{discoveryResult.matched_filings}</strong><span className="text-xs text-[#77796f]">Matched</span></div>
                  <div><strong className="block text-2xl">{discoveryResult.inserted}</strong><span className="text-xs text-[#77796f]">New document links saved</span></div>
                  <div><strong className="block text-2xl">{discoveryResult.unmatched}</strong><span className="text-xs text-[#77796f]">Unmatched</span></div>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><strong className="block text-2xl">{discoveryResult.filings_found}</strong><span className="text-xs text-[#77796f]">Filings found</span></div>
                    <div><strong className="block text-2xl">{discoveryResult.matched_to_ipo_master}</strong><span className="text-xs text-[#77796f]">Matched to IPO database</span></div>
                    <div><strong className="block text-2xl">{discoveryResult.unmatched}</strong><span className="text-xs text-[#77796f]">Need matching review</span></div>
                  </div>
                  <div className="mt-4 max-h-[420px] overflow-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="sticky top-0 bg-[#f1f1e9] text-xs uppercase text-[#686b62]"><tr><th className="px-3 py-3">SEBI issuer / filing</th><th className="px-3 py-3">Matched IPO</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Filing</th></tr></thead>
                      <tbody>{(discoveryResult.records || []).map((doc: any, index: number) => <tr key={doc.source_url || index} className="border-t border-[#eeede5]"><td className="px-3 py-3"><a href={doc.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#28734d] underline">{doc.issuer_name} ↗</a><span className="block text-xs text-[#77796f]">{doc.symbol || 'No symbol'}</span></td><td className="px-3 py-3">{doc.matched_company || 'Unmatched'}</td><td className="px-3 py-3">{doc.document_type}</td><td className="px-3 py-3">{doc.filing_date || '—'}</td></tr>)}</tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-xs text-[#77796f]">{discoveryResult.note}</p>
                </>
              )}
            </div>
          )}
        </section>

        <section className="mt-8 border border-[#deded4] bg-white p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Bulk extraction engine · Phase 2</p>
          <h2 className="mt-2 text-2xl font-semibold">Inspect saved SEBI PDFs</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#686b62]">Load saved official filings, locate the direct SEBI PDF, and sample text. One document and up to 20 selected pages per request. No financial figures are imported.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" disabled={bulkBusy || pdfBusy} onClick={runBulkFinancialProcess} className="bg-[#28734d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{bulkBusy ? 'Scanning PDFs…' : 'Start / resume automatic PDF scan'}</button><button type="button" disabled={pdfBusy || bulkBusy} onClick={loadSavedFilings} className="bg-[#28734d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{pdfBusy ? 'Working…' : 'Refresh filing queue'}</button></div>
          <p className="mt-2 text-xs text-[#77796f]">The scheduled background worker automatically scans saved PDFs every 2 minutes in resumable 10-page chunks and parses completed documents into review-only candidates. This button remains a manual fallback: it runs up to 40 five-page chunks and resumes from the saved page. No manual page selection is needed for the scheduled pipeline.</p>
          {bulkError && <p role="alert" className="mt-3 text-sm text-red-700">{bulkError}</p>}
          {bulkResult && <div className="mt-4 border border-[#deded4] bg-[#f7f6f1] p-4"><strong className="text-sm">PDF scan progress · {bulkResult.processed || 0} completed filing(s)</strong>{bulkResult.progress && <p className="mt-2 text-sm font-medium text-[#28734d]">{bulkResult.progress}</p>}{(bulkResult.results || []).map((r: any) => <p key={r.document_id} className="mt-2 text-xs"><strong>{r.issuer_name}</strong> — {r.status}{r.page_count ? ` · ${r.page_count} pages · ${r.financial_pages_found} financial candidate pages` : ''}</p>)}<p className="mt-2 text-xs text-[#686b62]">{bulkResult.note}</p></div>}
          {pdfError && <p role="alert" className="mt-4 text-sm text-red-700">{pdfError}</p>}
          {parseError && <p role="alert" className="mt-4 text-sm text-red-700">{parseError}</p>}
          {parseResult && <div className="mt-4 border border-[#deded4] bg-[#f7f6f1] p-4">
            <strong className="text-sm">{parseResult.issuer_name} · Parsed financial candidates</strong>
            <p className="mt-1 text-xs text-[#686b62]">Annual values detected: {parseResult.checks?.annual_values_found ?? 0}/3 · Unit: {parseResult.candidates?.[0]?.source_unit || 'unknown'} · Human review required</p>
            <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-[#eaeae1]"><tr>{['Year','Revenue','Profit after tax','Total assets','Total liabilities*','Total equity'].map(x => <th key={x} className="px-2 py-2">{x}</th>)}</tr></thead><tbody>{(parseResult.candidates || []).map((v: any) => <tr key={v.financial_year} className="border-t border-[#deded4]"><td className="px-2 py-2 font-semibold">{v.financial_year}</td><td className="px-2 py-2">{v.revenue ?? 'Review'}</td><td className="px-2 py-2">{v.profit ?? 'Review'}</td><td className="px-2 py-2">{v.assets ?? 'Review'}</td><td className="px-2 py-2">{v.liabilities ?? 'Review'}</td><td className="px-2 py-2">{v.net_worth ?? 'Review'}</td></tr>)}</tbody></table></div>
            <p className="mt-2 text-xs text-[#686b62]">*Liabilities are derived as total assets less total equity. Values are converted to ₹ crore. These are draft candidates only; nothing is inserted into IPO financial records.</p>
            <p className="mt-1 text-xs text-[#686b62]">{parseResult.note}</p>
          </div>}
          {pdfResult && <div className="mt-4 border border-[#d8e5d9] bg-[#f5f8f2] p-4 text-sm"><strong>{pdfResult.issuer_name}</strong> · {pdfResult.action === 'inspect_complete' ? 'PDF inspected' : 'Text extracted'} · {pdfResult.pdf_page_count} pages · {pdfResult.pdf_size_bytes ? Math.round(pdfResult.pdf_size_bytes / 1024) + ' KB' : pdfResult.text_characters + ' characters'}<p className="mt-1 text-xs text-[#686b62]">{pdfResult.note}</p>{pdfResult.keyword_hits?.length > 0 && <p className="mt-2 text-xs">Financial keywords: {pdfResult.keyword_hits.join(', ')}</p>}{pdfResult.pages?.slice(0, 3).map((p: any) => <p key={p.page} className="mt-2 text-xs"><strong>Page {p.page}:</strong> {p.text.slice(0, 350)}{p.text.length > 350 ? '…' : ''}</p>)}</div>}
          {savedFilings.length > 0 && <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#f1f1e9] text-xs uppercase text-[#686b62]"><tr><th className="px-3 py-3">Issuer</th><th className="px-3 py-3">Filing</th><th className="px-3 py-3">PDF status</th><th className="px-3 py-3">Actions</th></tr></thead><tbody>{savedFilings.map((doc: any) => <tr key={doc.id} className="border-t border-[#eeede5]"><td className="px-3 py-3 font-semibold">{doc.issuer_name}<span className="block text-xs font-normal text-[#77796f]">{doc.symbol || 'No symbol'}</span></td><td className="px-3 py-3">{doc.document_type} · {doc.filing_date || '—'}</td><td className="px-3 py-3">{doc.extraction_status || 'pending'}{doc.pdf_page_count ? ' · ' + doc.pdf_page_count + ' pages' : ''}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-2"><button type="button" disabled={pdfBusy} onClick={() => runPdfAction('inspect', doc.id)} className="font-semibold text-[#28734d] underline disabled:opacity-40">Inspect PDF</button>{doc.pdf_page_count && <button type="button" disabled={pdfBusy} onClick={() => runPdfAction('extract', doc.id)} className="font-semibold text-[#28734d] underline disabled:opacity-40">Extract selected pages</button>}{doc.extraction_status === 'text_extracted' && <button type="button" disabled={pdfBusy} onClick={() => runFinancialParse(doc.id)} className="font-semibold text-[#28734d] underline disabled:opacity-40">Parse financial tables</button>}</div></td></tr>)}</tbody></table>
          {savedFilings.some((doc: any) => doc.extraction_payload?.parsed_financial_candidates) && <section className="mt-6 border-t border-[#e8e8df] pt-5">
            <h3 className="text-lg font-semibold">Saved financial candidates · human review</h3>
            <p className="mt-1 text-xs text-[#686b62]">These values are stored for review only. They are not published in the IPO financial database.</p>
            <div className="mt-4 space-y-4">
              {savedFilings.filter((doc: any) => doc.extraction_payload?.parsed_financial_candidates).map((doc: any) => {
                const parsed = doc.extraction_payload.parsed_financial_candidates;
                const candidates = parsed.candidates || parsed.financial_years || [];
                return <div key={doc.id} className="border border-[#deded4] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><strong>{doc.issuer_name}</strong><p className="mt-1 text-xs text-[#686b62]">{doc.document_type} · {doc.document_status || 'status unknown'} · {candidates.length} candidate year(s)</p></div>
                    {doc.pdf_url && <a href={doc.pdf_url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#28734d] underline">Open SEBI PDF ↗</a>}
                  </div>
                  {(parsed.source_basis || parsed.notes || doc.review_notes) && <p className="mt-2 text-xs leading-5 text-[#686b62]">{parsed.source_basis || parsed.notes || doc.review_notes}</p>}
                  {candidates.length > 0 && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead className="bg-[#f1f1e9]"><tr>{['Year','Revenue (₹ Cr)','PAT (₹ Cr)','Assets (₹ Cr)','Liabilities (₹ Cr)','Equity (₹ Cr)'].map(label => <th key={label} className="px-2 py-2">{label}</th>)}</tr></thead><tbody>{candidates.map((v: any, index: number) => <tr key={v.financial_year || index} className="border-t border-[#deded4]"><td className="px-2 py-2 font-semibold">{v.financial_year}</td><td className="px-2 py-2">{v.revenue ?? 'Review'}</td><td className="px-2 py-2">{v.profit ?? 'Review'}</td><td className="px-2 py-2">{v.assets ?? 'Review'}</td><td className="px-2 py-2">{v.liabilities ?? 'Review'}</td><td className="px-2 py-2">{v.net_worth ?? 'Review'}</td></tr>)}</tbody></table></div>}
                  <p className="mt-2 text-[11px] text-[#77796f]">{parsed.notes || doc.review_notes || 'Candidate figures require human source review before approval.'} {parsed.source_printed_pages?.length ? 'Printed prospectus pages: ' + parsed.source_printed_pages.join(', ') + '.' : ''}</p>
                </div>;
              })}
            </div>
          </section>}
          <div className="mt-4 flex flex-wrap items-end gap-3"><label className="text-xs font-semibold text-[#686b62]">Start page<input type="number" min="1" value={pageStart} onChange={e => setPageStart(e.target.value)} className="mt-1 block w-24 border border-[#d5d5ca] px-3 py-2 text-sm" /></label><label className="text-xs font-semibold text-[#686b62]">End page<input type="number" min="1" value={pageEnd} onChange={e => setPageEnd(e.target.value)} className="mt-1 block w-24 border border-[#d5d5ca] px-3 py-2 text-sm" /></label><span className="text-xs text-[#77796f]">Maximum 20 pages per request.</span></div></div>}
          <p className="mt-4 text-xs leading-5 text-[#77796f]">PDFs above 15 MB or without selectable text are flagged. Scanned PDFs need OCR. Bulk processing saves candidate pages only; no financial values are copied into IPO financial records.</p>
        </section>

        <section className="mt-8 border border-[#deded4] bg-white p-5 sm:p-7">
          <form onSubmit={searchIPOs} className="flex flex-col gap-3 sm:flex-row">
            <label className="flex-1">
              <span className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Issuer name or symbol</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. TMC Transformers, INTEGRIS" className="mt-2 w-full border border-[#d5d5ca] bg-white px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
            </label>
            <button disabled={loading} className="mt-5 bg-[#28734d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#205c3d] disabled:opacity-50 sm:mt-6">{loading ? 'Searching…' : 'Find IPO record'}</button>
          </form>
          {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          {searched && records.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[#77796f]">{records.length} matching IPO record(s)</p>
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-[#f1f1e9] text-xs uppercase text-[#686b62]"><tr><th className="px-3 py-3">Issuer</th><th className="px-3 py-3">Symbol</th><th className="px-3 py-3">Board / type</th><th className="px-3 py-3">Issue dates</th><th className="px-3 py-3">Select</th></tr></thead>
                <tbody>{records.map((ipo) => (
                  <tr key={ipo.id} className="border-t border-[#eeede5]">
                    <td className="px-3 py-3 font-semibold">{ipo.company_name}<span className="block text-xs font-normal text-[#77796f]">{ipo.market || '—'} · {ipo.status || 'unknown'}</span></td>
                    <td className="px-3 py-3">{ipo.symbol || '—'}</td>
                    <td className="px-3 py-3">{ipo.ipo_type || '—'}</td>
                    <td className="px-3 py-3">{ipo.open_date || '—'} → {ipo.close_date || '—'}</td>
                    <td className="px-3 py-3"><button type="button" onClick={() => selectIPO(ipo)} className="font-semibold text-[#28734d] underline underline-offset-4">Review match</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>

        {selected && (
          <section className="mt-6 border border-[#deded4] bg-white p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wide text-[#28734d]">Selected IPO master record</p>
            <h2 className="mt-2 text-2xl font-semibold">{selected.company_name}</h2>
            <p className="mt-1 text-sm text-[#686b62]">{selected.symbol || 'No symbol'} · {selected.ipo_type || 'IPO type not specified'} · {selected.open_date || '—'} to {selected.close_date || '—'}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <a href={nseAdsUrl} target="_blank" rel="noopener noreferrer" className="border border-[#deded4] p-4 hover:border-[#28734d]"><strong className="block text-sm">NSE Public Issue Advertisements ↗</strong><span className="mt-2 block text-xs leading-5 text-[#686b62]">Match issuer name, IPO type, board and filing / RHP advertisement dates.</span></a>
              <a href={nseOfferDocsUrl} target="_blank" rel="noopener noreferrer" className="border border-[#deded4] p-4 hover:border-[#28734d]"><strong className="block text-sm">NSE Public Offer Documents ↗</strong><span className="mt-2 block text-xs leading-5 text-[#686b62]">Find the draft or final offer document and open the original PDF.</span></a>
              <a href={sebiFilingsUrl} target="_blank" rel="noopener noreferrer" className="border border-[#deded4] p-4 hover:border-[#28734d]"><strong className="block text-sm">SEBI Public Issue Filings ↗</strong><span className="mt-2 block text-xs leading-5 text-[#686b62]">Cross-check issuer, filing type and filing date against the regulator record.</span></a>
            </div>
            <div className="mt-5 border-l-4 border-[#28734d] bg-[#f5f6f0] p-4 text-sm leading-6">
              <strong>Do not accept a name-only match.</strong> Confirm the issuer legal name and the specific issue, then use the RHP / final prospectus for final offer financials. Record standalone vs consolidated basis, reporting period, audited status, document type, page number and the direct source URL. DRHP values may be revised in the RHP.
            </div>
            <h3 className="mt-7 font-semibold">Existing financial records and source links</h3>
            {documents.length === 0 ? (
              <p className="mt-2 text-sm text-[#77796f]">No financial records are linked to this IPO yet. After confirming the official filing, add the figures and source details from the Financials tab in Admin.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-[#f1f1e9] text-xs uppercase text-[#686b62]"><tr><th className="px-3 py-3">Financial year</th><th className="px-3 py-3">Document</th><th className="px-3 py-3">Source</th><th className="px-3 py-3">Status</th></tr></thead>
                  <tbody>{documents.map((doc) => (
                    <tr key={doc.id} className="border-t border-[#eeede5]"><td className="px-3 py-3">{doc.financial_year}</td><td className="px-3 py-3">{doc.document_type || '—'}</td><td className="px-3 py-3">{doc.source_url ? <a href={doc.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#28734d] underline">Open source ↗</a> : doc.source_name || 'Missing source URL'}</td><td className="px-3 py-3">{doc.data_status || 'unknown'}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            <Link href="/admin" className="mt-5 inline-flex bg-[#20251f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#343b33]">Open Admin Financials tab →</Link>
          </section>
        )}

        <p className="mt-8 text-xs leading-5 text-[#77796f]">Source pages are official exchange / regulator destinations. IPO RADAR does not scrape or bulk-download documents from these pages in this workflow. All imported master records remain unverified until checked against the primary filing.</p>
      </div>
    </main>
  );
}
