'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Coverage = {
  ipoRecords: number;
  ipoVerified: number;
  subscriptionRows: number;
  subscriptionVerified: number;
  subscriptionAsOf: string | null;
  financialRows: number;
  financialVerified: number;
  gmpRows: number;
  gmpVerified: number;
  refreshedAt: string | null;
};

const emptyCoverage: Coverage = {
  ipoRecords: 0,
  ipoVerified: 0,
  subscriptionRows: 0,
  subscriptionVerified: 0,
  subscriptionAsOf: null,
  financialRows: 0,
  financialVerified: 0,
  gmpRows: 0,
  gmpVerified: 0,
  refreshedAt: null,
};

const sources = [
  {
    name: 'SEBI – Public Issues',
    type: 'Official regulator',
    detail: 'Public issue filings and offer documents. Use the filed RHP or Prospectus as the primary reference for issuer disclosures.',
    url: 'https://www.sebi.gov.in/filings/public-issues.html',
  },
  {
    name: 'SEBI – Exchange Data Directory',
    type: 'Official regulator',
    detail: 'SEBI-maintained directory linking to NSE and BSE sources for current and upcoming equity issues, issue details, performance trackers and SME IPOs.',
    url: 'https://www.sebi.gov.in/Curation_Links_for_Securities_Market_Data.html',
  },
  {
    name: 'NSE – IPO & Bid Details',
    type: 'Official exchange',
    detail: 'NSE public-issues page publishes issue periods and NSE or consolidated bid and subscription details.',
    url: 'https://www.nseindia.in/market-data/all-upcoming-issues-ipo',
  },
  {
    name: 'NSE – Historical Primary Market Data',
    type: 'Official exchange data portal',
    detail: 'Historical primary-market tables and issue-wise analysis. NSE states this portal is updated monthly for the previous month.',
    url: 'https://data.nseindia.com/primary-market',
  },
  {
    name: 'BSE – Public Issues',
    type: 'Official exchange',
    detail: 'Current and historical public-issue information published by BSE.',
    url: 'https://www.bseindia.com/markets/PublicIssues/IPOIssues_new.aspx?id=1&Type=p',
  },
  {
    name: 'IPOs.markets',
    type: 'Secondary data feed',
    detail: 'Used as a convenience feed for historical IPO and subscription records. It is not a regulator or exchange and its data is not treated as independently verified.',
    url: 'https://ipos.markets/data',
  },
  {
    name: 'The IPO List',
    type: 'Secondary curated dataset',
    detail: 'Complementary dataset used for missing-field enrichment, including lot size, dates, price bands and listing gains. Its methodology says issue facts originate from prospectuses and exchange announcements; calculated and estimated figures are distinguished. Imported values remain unverified in IPO RADAR.',
    url: 'https://theipolist.in/ipo-data',
  },
  {
    name: 'IPO Ji',
    type: 'Secondary subscription-data reference',
    detail: 'Used for selected time-stamped category-wise subscription snapshots when the primary mirror had not yet published a current snapshot. These values are labelled unverified and retain the source timestamp; they are not presented as exchange-verified records.',
    url: 'https://www.ipoji.com/ipo-subscription-status-live-bidding-data-bse-nse',
  },
  {
    name: 'IPODeck',
    type: 'Secondary historical dataset',
    detail: 'Used for selected historical listing-day opening returns and cross-checks. IPODeck states that listing prices come from NSE/BSE daily bhavcopies and permits reuse with attribution. Imported values remain unverified in IPO RADAR.',
    url: 'https://ipodeck.com/download/',
  },
];

function dateLabel(value: string | null) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST';
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-[#dce8df] bg-white p-5 shadow-[0_6px_20px_rgba(30,75,44,0.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(30,75,44,0.08)]">
      <p className="text-xs font-bold uppercase tracking-[1.3px] text-[#77796f]">{label}</p>
      <p className="mt-3 text-3xl font-black tracking-tight text-[#20251f]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[#77796f]">{note}</p>
    </div>
  );
}

export default function DataSourcesPage() {
  const [coverage, setCoverage] = useState<Coverage>(emptyCoverage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCoverage() {
      setLoading(true);
      setError('');
      const [
        ipoTotal, ipoVerified, subscriptionTotal, subscriptionVerified,
        subscriptionLatest, financialTotal, financialVerified, gmpTotal,
        gmpVerified, ipoLatest,
      ] = await Promise.all([
        supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India'),
        supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').eq('data_status', 'verified'),
        supabase.from('ipo_subscriptions').select('id', { count: 'exact', head: true }),
        supabase.from('ipo_subscriptions').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
        supabase.from('ipo_subscriptions').select('source_as_of').not('source_as_of', 'is', null).order('source_as_of', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('ipo_financials').select('id', { count: 'exact', head: true }),
        supabase.from('ipo_financials').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
        supabase.from('ipo_gmp').select('id', { count: 'exact', head: true }),
        supabase.from('ipo_gmp').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
        supabase.from('ipos').select('updated_at').eq('market', 'India').not('updated_at', 'is', null).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      ]);

      const failures = [ipoTotal, ipoVerified, subscriptionTotal, subscriptionVerified, subscriptionLatest, financialTotal, financialVerified, gmpTotal, gmpVerified, ipoLatest].filter((item) => item.error);
      if (!active) return;
      if (failures.length) {
        setError('Some coverage figures could not be loaded. Please refresh the page.');
      } else {
        setCoverage({
          ipoRecords: ipoTotal.count ?? 0,
          ipoVerified: ipoVerified.count ?? 0,
          subscriptionRows: subscriptionTotal.count ?? 0,
          subscriptionVerified: subscriptionVerified.count ?? 0,
          subscriptionAsOf: subscriptionLatest.data?.source_as_of ?? null,
          financialRows: financialTotal.count ?? 0,
          financialVerified: financialVerified.count ?? 0,
          gmpRows: gmpTotal.count ?? 0,
          gmpVerified: gmpVerified.count ?? 0,
          refreshedAt: ipoLatest.data?.updated_at ?? null,
        });
      }
      setLoading(false);
    }

    void loadCoverage();
    return () => { active = false; };
  }, []);

  const number = (value: number) => value.toLocaleString('en-IN');

  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 pb-14 pt-14">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Transparency centre</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">Data, sources & methodology</h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-[#686b62]">
          See where IPO RADAR data comes from, how much is currently available, and what has or has not been independently verified.
        </p>

        <div className="mt-9 rounded-2xl border border-[#dce8df] bg-[#edf5ef] p-6">
          <p className="font-bold">Important: coverage is not the same as verification.</p>
          <p className="mt-2 text-sm leading-6 text-[#555b51]">
            A record can be present in our database while still awaiting a check against an official filing or exchange disclosure. Unverified figures are labelled and should not be treated as confirmed facts or investment recommendations.
          </p>
          <p className="mt-2 text-xs text-[#686b62]">Last database refresh recorded: {loading ? 'Loading…' : dateLabel(coverage.refreshedAt)}</p>
        </div>

        {error && <p role="alert" className="mt-5 text-sm text-[#a34b35]">{error}</p>}

        <div className="mt-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Live database coverage</p>
            <h2 className="mt-2 text-2xl font-black">What is currently in the system</h2>
          </div>
          <span className="text-xs text-[#77796f]">{loading ? 'Updating…' : 'Counts from the database'}</span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Indian IPO records" value={loading ? '—' : number(coverage.ipoRecords)} note={loading ? 'Loading records' : `${number(coverage.ipoVerified)} marked verified; the rest remain unverified.`} />
          <Metric label="Subscription rows" value={loading ? '—' : number(coverage.subscriptionRows)} note={loading ? 'Loading records' : `${number(coverage.subscriptionVerified)} marked verified. Latest source snapshot: ${dateLabel(coverage.subscriptionAsOf)}.`} />
          <Metric label="Financial records" value={loading ? '—' : number(coverage.financialRows)} note={loading ? 'Loading records' : `${number(coverage.financialVerified)} marked verified; source-document review is required.`} />
          <Metric label="GMP records" value={loading ? '—' : number(coverage.gmpRows)} note={loading ? 'Loading records' : coverage.gmpRows === 0 ? 'No GMP records are currently available. We do not display invented estimates.' : `${number(coverage.gmpVerified)} marked verified. GMP is unofficial and speculative.`} />
        </div>

        <section className="mt-14">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Source hierarchy</p>
          <h2 className="mt-2 text-2xl font-black">Where information comes from</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {sources.map((source) => (
              <article key={source.name} className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(30,75,44,0.075)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">{source.name}</h3>
                  <span className="bg-[#edf1e9] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#28734d]">{source.type}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#686b62]">{source.detail}</p>
                <a href={source.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-bold text-[#28734d] underline underline-offset-4">Open source</a>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 grid gap-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Verification policy</p>
            <h2 className="mt-2 text-2xl font-black">How we handle figures</h2>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-[#555b51]">
              <li>• Offer dates, price bands and issue details should be checked against exchange or regulator disclosures.</li>
              <li>• Financial statements must be matched to the correct issuer, document, reporting period and standalone or consolidated scope.</li>
              <li>• Machine-extracted financial values remain candidates until a human review checks them against the filing pages.</li>
              <li>• Subscription multiples must retain their source timestamp and whether the snapshot is final or interim.</li>
              <li>• GMP is unofficial market chatter, not an exchange-confirmed price or a reliable prediction of listing performance.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">Using IPO RADAR</p>
            <h2 className="mt-2 text-2xl font-black">Research, then verify</h2>
            <p className="mt-4 text-sm leading-6 text-[#686b62]">
              Use the platform to organise IPO information and compare disclosed data. Before making a decision, read the latest official offer document and understand the risks described by the issuer.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/explorer" className="rounded-full bg-[#16a34a] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#08783a]">Explore IPOs</Link>
              <Link href="/compare" className="rounded-full border border-[#dce8df] bg-white px-5 py-3 text-sm font-bold text-[#24583a] transition hover:border-[#16a34a] hover:bg-[#edf5ef]">Compare IPOs</Link>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
