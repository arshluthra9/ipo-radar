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

export default function AdminGMPSourcesPage() {
  const [sources, setSources] = useState<GMPSource[]>([]);
  const [form, setForm] = useState<SourceForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadSources() {
    const { data, error: queryError } = await supabase
      .from('ipo_gmp_sources')
      .select('*')
      .order('source_name', { ascending: true });
    if (queryError) setError('Could not load GMP sources: ' + queryError.message);
    else setSources((data || []) as GMPSource[]);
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
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      url = parsed.toString();
    } catch { setError('Enter a valid HTTP or HTTPS website URL.'); return; }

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
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold text-[#28734d] hover:underline">← Back to Admin</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">IPO RADAR / GMP operations</p>
        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">GMP Source Directory<span className="text-[#28734d]">.</span></h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#686b62]">Maintain the websites IPO RADAR uses as reference sources. Adding a website here records it in the directory; it does not automatically scrape or import its GMP values.</p>
          </div>
          <button onClick={startAdd} className="rounded-lg bg-[#28734d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205c3d]">+ Add source</button>
        </div>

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

        <section className="mt-8 border border-[#deded4] bg-white">
          <div className="flex items-center justify-between border-b border-[#deded4] px-5 py-4">
            <div><h2 className="font-semibold">Registered sources</h2><p className="mt-1 text-xs text-[#77796f]">{sources.length} sources · {sources.filter((source) => source.enabled).length} enabled</p></div>
          </div>
          {loading ? <p className="p-8 text-sm text-[#77796f]">Loading sources…</p> : sources.length === 0 ? <p className="p-8 text-sm text-[#77796f]">No sources added yet. Add the websites you want to compare.</p> : (
            <div className="divide-y divide-[#eeeDE5]">
              {sources.map((source) => (
                <article key={source.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{source.source_name}</h3><span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${source.enabled ? 'bg-[#edf6ef] text-[#28734d]' : 'bg-[#efeee8] text-[#77796f]'}`}>{source.enabled ? 'Enabled' : 'Paused'}</span></div>
                    <a href={source.source_url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-xs text-[#28734d] underline">{source.source_url}</a>
                    <p className="mt-2 text-xs text-[#77796f]">{source.source_type} · {source.collection_method} · Last checked: {dateLabel(source.last_checked_at)}{source.last_check_status ? ` · ${source.last_check_status}` : ''}</p>
                    {source.notes && <p className="mt-2 text-xs leading-5 text-[#686b62]">{source.notes}</p>}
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
