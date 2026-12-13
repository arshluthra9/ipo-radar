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

  async function searchIPOs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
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
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Admin</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / Official filings</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Offer document match<span className="text-[#28734d]">.</span></h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#686b62]">
          Find the exact IPO master record, then match it against an official exchange or SEBI filing. This is a document-discovery workflow, not an automatic financial-data extractor.
        </p>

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
                  <tr key={ipo.id} className="border-t border-[#eeeDE5]">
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
                    <tr key={doc.id} className="border-t border-[#eeeDE5]"><td className="px-3 py-3">{doc.financial_year}</td><td className="px-3 py-3">{doc.document_type || '—'}</td><td className="px-3 py-3">{doc.source_url ? <a href={doc.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#28734d] underline">Open source ↗</a> : doc.source_name || 'Missing source URL'}</td><td className="px-3 py-3">{doc.data_status || 'unknown'}</td></tr>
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
