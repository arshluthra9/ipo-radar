'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type GMPSource = {
  id: string;
  source_key: string;
  source_name: string;
  source_url: string;
  source_type: string;
  enabled: boolean;
  collection_method: string;
  notes: string | null;
  last_checked_at: string | null;
  last_check_status: string | null;
  created_at: string;
};

type ScanCandidate = {
  ipo_id: string;
  company_name: string;
  gmp_value: number;
  source: string;
  source_url: string;
  recorded_at: string;
  excerpt: string;
};

type ScanSourceResult = {
  source_id: string;
  source_name: string;
  source_url: string;
  status: string;
  checked_at: string;
  rows_detected: number;
  candidates: ScanCandidate[];
  error?: string;
};

type SourceScan = {
  checked_at: string;
  sources_checked: number;
  candidate_count: number;
  results: ScanSourceResult[];
  warning?: string;
  error?: string;
};

type CronJobHealth = {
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

type SourceForm = {
  source_name: string;
  source_url: string;
  source_type: string;
  collection_method: string;
  notes: string;
};

const emptyForm: SourceForm = {
  source_name: '',
  source_url: '',
  source_type: 'website',
  collection_method: 'manual',
  notes: '',
};

const inputClass = 'w-full rounded-lg border border-[#deded5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#28734d]';

function makeKey(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function dateLabel(value: string | null) {
  if (!value) return 'Never checked';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString('en-IN');
}

function sourceHealth(source: GMPSource) {
  if (!source.enabled) return { label: 'Paused', tone: 'bg-[#efeee8] text-[#77796f]' };
  if (source.collection_method !== 'html') return { label: 'Manual only', tone: 'bg-[#f4f0e5] text-[#876b2d]' };
  if (!source.last_checked_at) return { label: 'Awaiting scan', tone: 'bg-[#efeee8] text-[#77796f]' };
  if (Date.now() - new Date(source.last_checked_at).getTime() > 8 * 60 * 60 * 1000) {
    return { label: 'Check overdue', tone: 'bg-[#faece9] text-[#a33d31]' };
  }
  const status = source.last_check_status || '';
  if (status.startsWith('Failed:')) return { label: 'Fetch failed', tone: 'bg-[#faece9] text-[#a33d31]' };
  const match = status.match(/Fetched; (\d+) rows; (\d+) matches/);
  if (!match) return { label: 'Awaiting scan', tone: 'bg-[#efeee8] text-[#77796f]' };
  const rows = Number(match[1]);
  const matches = Number(match[2]);
  if (matches > 0) return { label: `${matches} IPO matches`, tone: 'bg-[#edf6ef] text-[#28734d]' };
  if (rows > 0) return { label: 'No IPO matches', tone: 'bg-[#f4f0e5] text-[#876b2d]' };
  return { label: 'No table rows', tone: 'bg-[#efeee8] text-[#77796f]' };
}

export default function AdminGMPSourcesPage() {
  const [sources, setSources] = useState<GMPSource[]>([]);
  const [cronHealth, setCronHealth] = useState<CronJobHealth | null>(null);
  const [ipoMasterHealth, setIpoMasterHealth] = useState<CronJobHealth | null>(null);
  const [form, setForm] = useState<SourceForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scan, setScan] = useState<SourceScan | null>(null);

  async function runScan() {
    setScanning(true);
    setError('');
    setSuccess('');
    setScan(null);
    const { data, error: invokeError } = await supabase.functions.invoke('ipo-gmp-source-preview', { body: {} });
    if (invokeError) setError('GMP source scan failed: ' + invokeError.message);
    else if (data?.error) setError(data.message || data.error);
    else setScan(data as SourceScan);
    setScanning(false);
  }

  async function copyCandidates() {
    if (!scan) return;
    const candidates = scan.results.flatMap((result) => result.candidates);
    const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [
      ['IPO name', 'GMP value', 'Source name', 'Source URL', 'Recorded at'].map(quote).join(','),
      ...candidates.map((item) => [item.company_name, item.gmp_value, item.source, item.source_url, item.recorded_at].map(quote).join(',')),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(csv);
      setSuccess(`Copied ${candidates.length} candidate GMP rows. Paste them into Admin → GMP Management → Bulk GMP import.`);
    } catch {
      setError('Clipboard access was blocked. You can still review the candidate rows below.');
    }
  }

  async function loadSources() {
    const [sourceResult, healthResult] = await Promise.all([
      supabase.from('ipo_gmp_sources').select('*').order('source_name', { ascending: true }),
      supabase.rpc('admin_cron_health'),
    ]);
    if (sourceResult.error) setError('Could not load GMP sources: ' + sourceResult.error.message);
    else setSources((sourceResult.data || []) as GMPSource[]);
    const jobs = (healthResult.data || []) as CronJobHealth[];
    setCronHealth(jobs.find((job) => job.job_name === 'ipo-radar-gmp-refresh-every-4-hours') || null);
    setIpoMasterHealth(jobs.find((job) => job.job_name === 'ipo-radar-ipo-master-refresh') || null);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        window.location.replace('/login');
        return;
      }
      const { data: admin, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', authData.user.id)
        .maybeSingle();
      if (adminError || !admin) {
        window.location.replace('/dashboard');
        return;
      }
      if (active) await loadSources();
    }
    verifyAndLoad();
    return () => { active = false; };
  }, []);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
    setError('');
    setSuccess('');
  }

  function startEdit(source: GMPSource) {
    setEditingId(source.id);
    setForm({
      source_name: source.source_name,
      source_url: source.source_url,
      source_type: source.source_type,
      collection_method: source.collection_method,
      notes: source.notes || '',
    });
    setFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function saveSource(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.source_name.trim()) { setError('Enter a source name.'); return; }
    let url = '';
    try {
      const parsed = new URL(form.source_url.trim());
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || (parsed.port && parsed.port !== '443')) throw new Error();
      url = parsed.toString();
    } catch { setError('Enter a public HTTPS website URL using the standard port.'); return; }

    setSaving(true);
    setError('');
    setSuccess('');
    const payload = {
      source_key: makeKey(form.source_name),
      source_name: form.source_name.trim(),
      source_url: url,
      source_type: form.source_type,
      collection_method: form.collection_method,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    const result = editingId
      ? await supabase.from('ipo_gmp_sources').update(payload).eq('id', editingId)
      : await supabase.from('ipo_gmp_sources').insert(payload);
    if (result.error) setError('Could not save source: ' + result.error.message);
    else {
      setSuccess(editingId ? 'Source updated.' : 'Source added to the directory.');
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadSources();
    }
    setSaving(false);
  }

  async function toggleSource(source: GMPSource) {
    setError('');
    setSuccess('');
    const { error: updateError } = await supabase
      .from('ipo_gmp_sources')
      .update({ enabled: !source.enabled, updated_at: new Date().toISOString() })
      .eq('id', source.id);
    if (updateError) setError('Could not update source: ' + updateError.message);
    else {
      setSuccess(`${source.source_name} ${source.enabled ? 'paused' : 'enabled'}.`);
      await loadSources();
    }
  }

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Admin</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / GMP operations</p>
        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">GMP Source Directory<span className="text-[#28734d]">.</span></h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#686b62]">Maintain the websites IPO RADAR checks for GMP updates. Enabled automatic sources are checked every four hours; supported HTML tables and source-specific APIs are parsed. New websites may need parser support before their values can be collected.</p>
          </div>
          <button onClick={startAdd} className="rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205c3d]">+ Add source</button>
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="GMP and IPO automation health">
          <div className="rounded-xl border border-[#deded5] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Automatic schedule</p>
            <p className="mt-2 text-lg font-semibold">{cronHealth ? (cronHealth.active ? 'Active' : 'Paused') : 'Status unavailable'}</p>
            <p className="mt-1 text-xs text-[#77796f]">{cronHealth ? (cronHealth.schedule === '0 */4 * * *' ? 'Every 4 hours' : cronHealth.schedule) : 'Status unavailable'}</p>
          </div>
          <div className="rounded-xl border border-[#deded5] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Last scheduled run</p>
            <p className="mt-2 text-sm font-semibold">{dateLabel(cronHealth?.last_started_at || null)}</p>
            <p className="mt-1 text-xs text-[#77796f]">{cronHealth?.last_status || (cronHealth ? 'No run recorded' : 'Status unavailable')}</p>
          </div>
          <div className="rounded-xl border border-[#deded5] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Successful runs · 24h</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{cronHealth?.successes_24h ?? '—'}</p>
          </div>
          <div className="rounded-xl border border-[#deded5] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">Failed runs · 24h</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{cronHealth?.failures_24h ?? '—'}</p>
            {cronHealth?.last_message && cronHealth.last_status === 'failed' && <p className="mt-1 text-xs text-[#a33d31]">{cronHealth.last_message}</p>}
          </div>
          <div className="rounded-xl border border-[#deded5] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#77796f]">IPO master refresh</p>
            <p className="mt-2 text-lg font-semibold">{ipoMasterHealth ? (ipoMasterHealth.active ? 'Active' : 'Paused') : 'Status unavailable'}</p>
            <p className="mt-1 text-xs text-[#77796f]">{ipoMasterHealth ? (ipoMasterHealth.schedule === '40 2 * * *' ? 'Daily · 8:10 AM IST' : ipoMasterHealth.schedule) : 'Schedule unavailable'}</p>
            <p className="mt-2 text-xs text-[#77796f]">Last run: {dateLabel(ipoMasterHealth?.last_started_at || null)}</p>
            <p className="mt-1 text-xs text-[#77796f]">{ipoMasterHealth?.successes_24h ?? '—'} successful · {ipoMasterHealth?.failures_24h ?? '—'} failed in 24h</p>
          </div>
        </section>

        {error && <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {success && <div role="status" className="mt-6 border border-[#b8d8c3] bg-[#edf6ef] p-4 text-sm text-[#205c3d]">{success}</div>}

        {formOpen && (
          <form onSubmit={saveSource} className="mt-7 border border-[#deded4] bg-white p-5 sm:p-7">
            <h2 className="text-lg font-semibold">{editingId ? 'Edit GMP source' : 'Add a GMP source'}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-[#686b62]">Source name
                <input className={inputClass + ' mt-2'} required value={form.source_name} onChange={(e) => setForm((v) => ({ ...v, source_name: e.target.value }))} placeholder="Website / publication name" />
              </label>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#686b62]">Website URL
                <input className={inputClass + ' mt-2'} required type="url" value={form.source_url} onChange={(e) => setForm((v) => ({ ...v, source_url: e.target.value }))} placeholder="https://example.com/ipo-gmp" />
              </label>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#686b62]">Source type
                <select className={inputClass + ' mt-2'} value={form.source_type} onChange={(e) => setForm((v) => ({ ...v, source_type: e.target.value }))}>
                  <option value="website">Website</option><option value="publication">Publication</option><option value="community">Community</option><option value="other">Other</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#686b62]">Collection method
                <select className={inputClass + ' mt-2'} value={form.collection_method} onChange={(e) => setForm((v) => ({ ...v, collection_method: e.target.value }))}>
                  <option value="manual">Manual entry</option><option value="rss">RSS feed</option><option value="api">API / data feed</option><option value="html">Website parser</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#686b62] sm:col-span-2">Notes
                <textarea className={inputClass + ' mt-2 min-h-24'} value={form.notes} onChange={(e) => setForm((v) => ({ ...v, notes: e.target.value }))} placeholder="Coverage, update frequency, special handling…" />
              </label>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button disabled={saving} className="rounded-lg bg-[#28734d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save source'}</button>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-[#deded5] px-5 py-2.5 text-sm font-semibold">Cancel</button>
            </div>
          </form>
        )}

        <section className="mt-7 grid gap-3 sm:grid-cols-3">
          <div className="border border-[#deded4] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#77796f]">Automatic refresh</p>
            <p className="mt-2 text-xl font-semibold text-[#28734d]">Every 4 hours</p>
            <p className="mt-1 text-xs text-[#77796f]">Runs automatically through the database scheduler.</p>
          </div>
          <div className="border border-[#deded4] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#77796f]">Automatic scan enabled</p>
            <p className="mt-2 text-xl font-semibold">{sources.filter((source) => source.enabled && source.collection_method === 'html').length} sources</p>
            <p className="mt-1 text-xs text-[#77796f]">Enabled HTML sources checked every four hours; matches depend on each site’s available page layout.</p>
          </div>
          <div className="border border-[#deded4] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#77796f]">Manual-only / pending parser</p>
            <p className="mt-2 text-xl font-semibold">{sources.filter((source) => source.enabled && source.collection_method !== 'html').length} sources</p>
            <p className="mt-1 text-xs text-[#77796f]">These remain in the directory until a compatible automatic parser is available.</p>
          </div>
        </section>

        <section className="mt-7 border border-[#deded4] bg-white p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">Collection preview</p>
              <h2 className="mt-2 text-xl font-semibold">Scan enabled GMP websites</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#686b62]">Fetches each enabled website and looks for IPO/GMP columns in its HTML tables. Results are candidates only; review them before importing.</p>
            </div>
            <button type="button" onClick={runScan} disabled={scanning || loading || sources.filter((source) => source.enabled).length === 0} className="rounded-lg bg-[#20251f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {scanning ? 'Scanning websites…' : 'Scan enabled sources'}
            </button>
          </div>
          {scan && (
            <div className="mt-5 border-t border-[#eeede5] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">{scan.sources_checked} websites checked · {scan.candidate_count} candidate rows · {dateLabel(scan.checked_at)}</p>
                <button type="button" onClick={copyCandidates} disabled={scan.candidate_count === 0} className="rounded-lg border border-[#28734d] px-4 py-2 text-sm font-semibold text-[#28734d] disabled:opacity-40">Copy candidates as CSV</button>
              </div>
              {scan.warning && <p className="mt-3 text-xs leading-5 text-[#a16b36]">{scan.warning}</p>}
              <div className="mt-4 space-y-3">
                {scan.results.map((result) => (
                  <div key={result.source_id} className="rounded-lg border border-[#e5e4dc] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div><p className="text-sm font-semibold">{result.source_name}</p><a href={result.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#28734d] underline">{result.source_url}</a></div>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${result.status === 'fetched' ? 'bg-[#edf6ef] text-[#28734d]' : 'bg-red-50 text-red-700'}`}>{result.status}</span>
                    </div>
                    <p className="mt-2 text-xs text-[#77796f]">{result.rows_detected} table rows detected · {result.candidates.length} IPO matches{result.error ? ` · ${result.error}` : ''}</p>
                    {result.candidates.length > 0 && (
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[480px] text-left text-xs">
                          <thead><tr className="border-b border-[#e5e4dc] text-[#77796f]"><th className="py-2 pr-3">IPO</th><th className="py-2 pr-3">GMP</th><th className="py-2">Matched table row</th></tr></thead>
                          <tbody>{result.candidates.map((item) => <tr key={item.ipo_id} className="border-b border-[#f0efe8]"><td className="py-2 pr-3 font-semibold">{item.company_name}</td><td className="py-2 pr-3 tabular-nums">₹{item.gmp_value}</td><td className="py-2 text-[#77796f]">{item.excerpt}</td></tr>)}</tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mt-8 border border-[#deded4] bg-white">
          <div className="flex items-center justify-between border-b border-[#deded4] px-5 py-4">
            <div><h2 className="font-semibold">Registered sources</h2><p className="mt-1 text-xs text-[#77796f]">{sources.length} sources · {sources.filter((source) => source.enabled).length} enabled</p></div>
          </div>
          {loading ? <p className="p-8 text-sm text-[#77796f]">Loading sources…</p> : sources.length === 0 ? <p className="p-8 text-sm text-[#77796f]">No sources added yet. Add the websites you want to compare.</p> : (
            <div className="divide-y divide-[#eeede5]">
              {sources.map((source) => (
                <article key={source.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{source.source_name}</h3><span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${source.enabled ? 'bg-[#edf6ef] text-[#28734d]' : 'bg-[#efeee8] text-[#77796f]'}`}>{source.enabled ? 'Enabled' : 'Paused'}</span><span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${sourceHealth(source).tone}`}>{sourceHealth(source).label}</span></div>
                    <a href={source.source_url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-xs text-[#28734d] underline">{source.source_url}</a>
                    <p className="mt-2 text-xs text-[#77796f]">{source.source_type} · {source.collection_method} · Last checked: {dateLabel(source.last_checked_at)}{source.last_check_status ? ` · ${source.last_check_status}` : ''}</p>
                    {source.collection_method === 'html' && source.enabled ? <p className="mt-2 text-xs leading-5 text-[#686b62]">Automatically scanned every four hours. Only matched IPO/GMP rows are saved.</p> : source.notes && <p className="mt-2 text-xs leading-5 text-[#686b62]">{source.notes}</p>}
                  </div>
                  <div className="flex shrink-0 gap-3"><button onClick={() => startEdit(source)} className="text-sm font-semibold text-[#28734d]">Edit</button><button onClick={() => toggleSource(source)} className="text-sm font-semibold text-[#20251f]">{source.enabled ? 'Pause' : 'Enable'}</button></div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
