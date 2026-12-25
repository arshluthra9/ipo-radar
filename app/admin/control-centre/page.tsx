'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type DocumentRow = {
  id: string;
  issuer_name: string | null;
  document_status: string | null;
  extraction_status: string | null;
  pdf_page_count: number | null;
  extraction_payload: any;
  extraction_error: string | null;
  updated_at: string | null;
};

type CronJob = {
  job_name: string;
  schedule: string;
  active: boolean;
  last_status: string | null;
  last_started_at: string | null;
  last_finished_at: string | null;
  successes_24h: number;
  failures_24h: number;
  last_message: string | null;
};

type QualitySnapshot = { missingSymbol: number; missingOpenDate: number; missingCloseDate: number; preIpoStages: number; missingPriceBand: number; missingIssueSize: number; unusualPriceBand: number; chronologyIssues: number; };

type Snapshot = {
  quality: QualitySnapshot;
  ipoTotal: number;
  ipoVerified: number;
  ipoUpdatedAt: string | null;
  subscriptionTotal: number;
  subscriptionVerified: number;
  subscriptionAsOf: string | null;
  financialTotal: number;
  financialVerified: number;
  financialUpdatedAt: string | null;
  gmpTotal: number;
  gmpVerified: number;
  documents: DocumentRow[];
};

const initial: Snapshot = {
  quality: { missingSymbol: 0, missingOpenDate: 0, missingCloseDate: 0, preIpoStages: 0, missingPriceBand: 0, missingIssueSize: 0, unusualPriceBand: 0, chronologyIssues: 0 },
  ipoTotal: 0, ipoVerified: 0, ipoUpdatedAt: null, subscriptionTotal: 0, subscriptionVerified: 0,
  subscriptionAsOf: null, financialTotal: 0, financialVerified: 0,
  financialUpdatedAt: null, gmpTotal: 0, gmpVerified: 0, documents: [],
};

function formatDate(value: string | null) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST';
}

function Metric({ title, value, detail, tone = 'neutral' }: {
  title: string; value: string; detail: string; tone?: 'neutral' | 'good' | 'warn' | 'bad';
}) {
  const toneClass = tone === 'good' ? 'border-[#b9d5c1] bg-[#f0f6f0]' :
    tone === 'warn' ? 'border-[#e5d4ae] bg-[#fbf7ed]' :
    tone === 'bad' ? 'border-[#e7c2b9] bg-[#fbf1ef]' : 'border-[#deded4] bg-white';
  return <article className={'border p-5 ' + toneClass}>
    <p className="text-xs font-bold uppercase tracking-[1.4px] text-[#77796f]">{title}</p>
    <p className="mt-3 text-3xl font-black tabular-nums text-[#20251f]">{value}</p>
    <p className="mt-2 text-xs leading-5 text-[#686b62]">{detail}</p>
  </article>;
}

function StatusPill({ label, tone }: { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }) {
  const classes = tone === 'good' ? 'bg-[#e5f0e7] text-[#28613e]' :
    tone === 'warn' ? 'bg-[#f5ecd8] text-[#765b20]' :
    tone === 'bad' ? 'bg-[#f7e6e2] text-[#963f31]' : 'bg-[#ecece6] text-[#66685f]';
  return <span className={'inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ' + classes}>{label}</span>;
}

export default function AdminControlCentrePage() {
  const [snapshot, setSnapshot] = useState<Snapshot>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [cronJobs, setCronJobs] = useState<CronJob[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      window.location.replace('/login');
      return;
    }
    const { data: admin, error: adminError } = await supabase
      .from('admin_users').select('user_id').eq('user_id', auth.user.id).maybeSingle();
    if (adminError || !admin) {
      window.location.replace('/dashboard');
      return;
    }

    const [ipoTotal, ipoVerified, missingSymbol, missingOpenDate, missingCloseDate, preIpoStages, missingPriceBand, missingIssueSize, unusualPriceBand, chronologyIssues, subscriptionTotal, subscriptionVerified, latestSubscription,
      financialTotal, financialVerified, latestFinancial, latestIpo, gmpTotal, gmpVerified, documentResult, cronHealth] = await Promise.all([
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India'),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').eq('data_status', 'verified'),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').contains('data_quality_flags', ['missing_symbol']),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').is('open_date', null),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').is('close_date', null),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').in('source_stage', ['drhp_filed', 'announced', 'sebi_observations', 'rhp_filed']),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').is('price_band', null),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').is('issue_size', null),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').contains('data_quality_flags', ['nonstandard_price_band_format']),
      supabase.from('ipos').select('id', { count: 'exact', head: true }).eq('market', 'India').contains('data_quality_flags', ['listing_date_before_close_date']),
      supabase.from('ipo_subscriptions').select('id', { count: 'exact', head: true }),
      supabase.from('ipo_subscriptions').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
      supabase.from('ipo_subscriptions').select('source_as_of').not('source_as_of', 'is', null).order('source_as_of', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('ipo_financials').select('id', { count: 'exact', head: true }),
      supabase.from('ipo_financials').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
      supabase.from('ipo_financials').select('created_at').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('ipos').select('updated_at').eq('market', 'India').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('ipo_gmp').select('id', { count: 'exact', head: true }),
      supabase.from('ipo_gmp').select('id', { count: 'exact', head: true }).eq('data_status', 'verified'),
      supabase.from('ipo_financial_documents')
        .select('id,issuer_name,document_status,extraction_status,pdf_page_count,extraction_payload,extraction_error,updated_at')
        .order('updated_at', { ascending: false }).limit(100),
      supabase.rpc('admin_cron_health'),
    ]);

    const failed = [ipoTotal, ipoVerified, missingSymbol, missingOpenDate, missingCloseDate, preIpoStages, missingPriceBand, missingIssueSize, unusualPriceBand, chronologyIssues, subscriptionTotal, subscriptionVerified, latestSubscription,
      financialTotal, financialVerified, latestFinancial, latestIpo, gmpTotal, gmpVerified, documentResult, cronHealth].some((item: any) => item.error);
    if (failed) {
      setError('Some admin metrics could not be loaded. Check your admin access and database connection, then refresh.');
    } else {
      setSnapshot({
        quality: { missingSymbol: missingSymbol.count || 0, missingOpenDate: missingOpenDate.count || 0, missingCloseDate: missingCloseDate.count || 0, preIpoStages: preIpoStages.count || 0, missingPriceBand: missingPriceBand.count || 0, missingIssueSize: missingIssueSize.count || 0, unusualPriceBand: unusualPriceBand.count || 0, chronologyIssues: chronologyIssues.count || 0 },
        ipoTotal: ipoTotal.count || 0, ipoVerified: ipoVerified.count || 0,
        ipoUpdatedAt: latestIpo.data?.updated_at || null,
        subscriptionTotal: subscriptionTotal.count || 0, subscriptionVerified: subscriptionVerified.count || 0,
        subscriptionAsOf: latestSubscription.data?.source_as_of || null,
        financialTotal: financialTotal.count || 0, financialVerified: financialVerified.count || 0,
        financialUpdatedAt: latestFinancial.data?.created_at || null,
        gmpTotal: gmpTotal.count || 0, gmpVerified: gmpVerified.count || 0,
        documents: (documentResult.data || []) as DocumentRow[],
      });
      setCronJobs((Array.isArray(cronHealth.data) ? cronHealth.data : []) as CronJob[]);
      setLastChecked(new Date().toISOString());
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const docs = snapshot.documents;
  const scanning = docs.filter((doc) => doc.extraction_status === 'pending' || doc.extraction_status === 'pdf_found');
  const extracted = docs.filter((doc) => doc.extraction_status === 'text_extracted');
  const failedDocs = docs.filter((doc) => doc.extraction_status === 'failed');
  const reviewDocs = docs.filter((doc) => doc.document_status === 'review_required');
  const subscriptionAgeHours = snapshot.subscriptionAsOf
    ? (Date.now() - new Date(snapshot.subscriptionAsOf).getTime()) / 3600000 : null;
  const subscriptionTone = subscriptionAgeHours === null ? 'warn' :
    subscriptionAgeHours > 72 ? 'warn' : 'good';

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">IPO RADAR / ADMIN</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Control Centre</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#686b62]">One place to check database coverage, source freshness and financial-document processing.</p>
            <p className="mt-2 text-xs text-[#77796f]">Last checked: {lastChecked ? formatDate(lastChecked) : 'Not checked yet'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => void load()} disabled={loading} className="bg-[#28734d] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{loading ? 'Refreshing…' : 'Refresh status'}</button>
            <Link href="/admin" className="border border-[#deded4] bg-white px-4 py-2.5 text-sm font-bold">Back to Admin</Link>
          </div>
        </div>

        {error && <div role="alert" className="mb-6 border border-[#e7c2b9] bg-[#fbf1ef] p-4 text-sm text-[#963f31]">{error}</div>}

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">Database coverage</h2>
            <StatusPill label={loading ? 'Checking' : error ? 'Needs attention' : 'Database reachable'} tone={loading ? 'neutral' : error ? 'bad' : 'good'} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="Indian IPO records" value={loading ? '—' : snapshot.ipoTotal.toLocaleString('en-IN')} detail={snapshot.ipoVerified.toLocaleString('en-IN') + ' marked verified. Latest record update: ' + formatDate(snapshot.ipoUpdatedAt)} />
            <Metric title="Subscription rows" value={loading ? '—' : snapshot.subscriptionTotal.toLocaleString('en-IN')} detail={snapshot.subscriptionVerified.toLocaleString('en-IN') + ' marked verified. Latest source: ' + formatDate(snapshot.subscriptionAsOf)} tone={subscriptionTone} />
            <Metric title="Financial records" value={loading ? '—' : snapshot.financialTotal.toLocaleString('en-IN')} detail={snapshot.financialVerified.toLocaleString('en-IN') + ' marked verified. Latest record added: ' + formatDate(snapshot.financialUpdatedAt)} tone={snapshot.financialVerified < snapshot.financialTotal ? 'warn' : 'good'} />
            <Metric title="GMP records" value={loading ? '—' : snapshot.gmpTotal.toLocaleString('en-IN')} detail={snapshot.gmpTotal === 0 ? 'No source-backed GMP rows are currently stored.' : snapshot.gmpVerified.toLocaleString('en-IN') + ' marked verified. GMP remains unofficial.'} tone={snapshot.gmpTotal === 0 ? 'warn' : 'neutral'} />
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">IPO data quality checks</h2>
            <StatusPill label="Review before publishing as verified" tone="warn" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Metric title="Missing symbols" value={loading ? '—' : snapshot.quality.missingSymbol.toLocaleString('en-IN')} detail="Imported IPO records with a missing-symbol quality flag." tone={snapshot.quality.missingSymbol ? 'warn' : 'good'} />
            <Metric title="Missing opening dates" value={loading ? '—' : snapshot.quality.missingOpenDate.toLocaleString('en-IN')} detail="IPO records without an opening date." tone={snapshot.quality.missingOpenDate ? 'warn' : 'good'} />
            <Metric title="Missing closing dates" value={loading ? '—' : snapshot.quality.missingCloseDate.toLocaleString('en-IN')} detail="IPO records without a closing date." tone={snapshot.quality.missingCloseDate ? 'warn' : 'good'} />
            <Metric title="Pre-IPO filing stages" value={loading ? '—' : snapshot.quality.preIpoStages.toLocaleString('en-IN')} detail="DRHP filed, announced, SEBI observations or RHP filed; issue dates may not yet be confirmed." tone={snapshot.quality.preIpoStages ? 'neutral' : 'good'} />
            <Metric title="Missing issue size" value={loading ? '—' : snapshot.quality.missingIssueSize.toLocaleString('en-IN')} detail="Records where the source feed did not provide an issue size." tone={snapshot.quality.missingIssueSize ? 'warn' : 'good'} />
            <Metric title="Missing price band" value={loading ? '—' : snapshot.quality.missingPriceBand.toLocaleString('en-IN')} detail="Records where the source feed did not provide a price band." tone={snapshot.quality.missingPriceBand ? 'warn' : 'good'} />
            <Metric title="Non-standard price bands" value={loading ? '—' : snapshot.quality.unusualPriceBand.toLocaleString('en-IN')} detail="Price-band text needs normalization or manual interpretation." tone={snapshot.quality.unusualPriceBand ? 'warn' : 'good'} />
            <Metric title="Possible FPO / date conflicts" value={loading ? '—' : snapshot.quality.chronologyIssues.toLocaleString('en-IN')} detail="The source listing date predates the issue window. This may be a follow-on offer or a date mismatch; review before treating it as an IPO listing event." tone={snapshot.quality.chronologyIssues ? 'warn' : 'good'} />
          </div>
          <p className="mt-3 text-xs leading-5 text-[#77796f]">These are review flags, not confirmed errors. Historical IPO records can legitimately have incomplete exchange symbols or non-standard price descriptions. No source values are automatically corrected or deleted.</p>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">Actual automation run health · last 24 hours</h2>
            <span className="text-xs text-[#77796f]">Read directly from Supabase Cron history</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {cronJobs.map((job) => {
              const tone = !job.active || job.failures_24h > 0 || job.last_status === 'failed' ? 'bad' : job.last_status === 'succeeded' ? 'good' : 'warn';
              const label = !job.active ? 'Disabled' : job.last_status || 'No runs yet';
              return <article key={job.job_name} className="border border-[#deded4] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold">{job.job_name.replaceAll('-', ' ')}</p>
                  <StatusPill label={label} tone={tone} />
                </div>
                <p className="mt-2 text-xs text-[#77796f]">{job.schedule} · {job.active ? 'Active' : 'Inactive'}</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div><p className="text-[10px] uppercase tracking-wide text-[#77796f]">Successful runs</p><p className="mt-1 text-xl font-black tabular-nums">{Number(job.successes_24h || 0).toLocaleString('en-IN')}</p></div>
                  <div><p className="text-[10px] uppercase tracking-wide text-[#77796f]">Failed runs</p><p className={'mt-1 text-xl font-black tabular-nums ' + (job.failures_24h > 0 ? 'text-[#963f31]' : '')}>{Number(job.failures_24h || 0).toLocaleString('en-IN')}</p></div>
                </div>
                <p className="mt-3 text-[11px] text-[#686b62]">Last finished: {formatDate(job.last_finished_at)}</p>
                {job.failures_24h > 0 && job.last_message && <p className="mt-2 break-words text-xs text-[#963f31]">Latest result: {job.last_message}</p>}
              </article>;
            })}
            {!loading && cronJobs.length === 0 && <p className="border border-[#e5d4ae] bg-[#fbf7ed] p-4 text-sm text-[#765b20]">Cron run history could not be loaded. Refresh the Control Centre or check admin permissions.</p>}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-4 text-lg font-black">Automation schedule configured</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['SEBI filing discovery', 'Daily · 08:00 IST', 'Finds newly published public-issue filings.'],
              ['IPO master refresh', 'Daily · 08:10 IST', 'Refreshes the India IPO master source.'],
              ['Subscription refresh', 'Every 2 min · 08:30–15:28 IST', 'Runs during the configured daytime window.'],
              ['Financial PDF worker', 'Every 2 min · 24 hours', 'Resumes saved document-scan checkpoints.'],
              ['Financial parser retry', 'Every 15 min · 24 hours', 'Retries parser work when candidate text is ready.'],
            ].map(([name, schedule, detail]) => (
              <article key={name} className="border border-[#deded4] bg-white p-5">
                <p className="text-sm font-bold">{name}</p>
                <p className="mt-2 text-sm font-black text-[#28734d]">{schedule}</p>
                <p className="mt-2 text-xs leading-5 text-[#686b62]">{detail}</p>
              </article>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-[#77796f]">These are the configured schedules, not proof that a particular run imported new data. Source publication times can lag behind successful worker runs.</p>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">Financial document pipeline</h2>
            <Link href="/admin/offer-documents" className="text-sm font-bold text-[#28734d] underline underline-offset-4">Open document review →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="Documents scanned" value={loading ? '—' : extracted.length.toString()} detail="Documents with selectable text extraction completed." tone="good" />
            <Metric title="In progress / queued" value={loading ? '—' : scanning.length.toString()} detail="Pending or partially scanned documents; checkpoints are retained." tone={scanning.length ? 'warn' : 'neutral'} />
            <Metric title="Needs human review" value={loading ? '—' : reviewDocs.length.toString()} detail="Issuer matching and extracted candidates are not auto-approved." tone={reviewDocs.length ? 'warn' : 'neutral'} />
            <Metric title="Failed / blocked" value={loading ? '—' : failedDocs.length.toString()} detail="Includes file-size limits and extraction failures." tone={failedDocs.length ? 'bad' : 'good'} />
          </div>
          <div className="mt-5 overflow-x-auto border-y border-[#deded4] bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#eeeee7] text-[10px] uppercase tracking-wide text-[#686b62]"><tr><th className="px-4 py-3">Issuer</th><th className="px-4 py-3">Document</th><th className="px-4 py-3">Scan progress</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3">Issue</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-4 py-10 text-center text-[#77796f]">Loading pipeline…</td></tr> :
                  docs.slice(0, 12).map((doc) => {
                    const nextPage = Number(doc.extraction_payload?.bulk_scan?.next_page || 1);
                    const total = doc.pdf_page_count || 0;
                    const progress = total > 0 ? Math.min(100, Math.round(((nextPage - 1) / total) * 100)) : 0;
                    const done = doc.extraction_status === 'text_extracted';
                    return <tr key={doc.id} className="border-t border-[#eeeDE5]">
                      <td className="px-4 py-3 font-semibold">{doc.issuer_name || 'Unknown issuer'}</td>
                      <td className="px-4 py-3"><span className="block">{doc.document_status || '—'}</span><span className="text-xs text-[#77796f]">{doc.extraction_status || 'not started'}</span></td>
                      <td className="px-4 py-3">{done ? 'Complete' : total ? ((nextPage - 1).toLocaleString('en-IN') + ' / ' + total.toLocaleString('en-IN') + ' pages') : 'Waiting for PDF details'}<div className="mt-1 h-1.5 w-36 bg-[#ecece6]"><div className="h-1.5 bg-[#28734d]" style={{ width: (done ? 100 : progress) + '%' }} /></div></td>
                      <td className="px-4 py-3 text-xs text-[#686b62]">{formatDate(doc.updated_at)}</td>
                      <td className="max-w-[240px] px-4 py-3 text-xs text-[#963f31]">{doc.extraction_error || '—'}</td>
                    </tr>;
                  })}
                {!loading && docs.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-[#77796f]">No financial documents have been discovered yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10 border-l-4 border-[#a16b36] bg-[#fbf7ed] p-5">
          <p className="font-bold">Important: this page reports stored evidence, not assumptions.</p>
          <p className="mt-2 text-sm leading-6 text-[#6d6048]">A successful scheduled request does not guarantee that a source published new data. The page does not claim to read Cron execution logs; it shows database coverage, the latest published subscription timestamp and saved PDF scan checkpoints. Financial figures remain unverified until reviewed against the original filing.</p>
        </section>
      </div>
    </main>
  );
}
