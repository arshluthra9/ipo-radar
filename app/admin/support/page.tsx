'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type SupportRequest = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: 'new' | 'in_progress' | 'closed';
};

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AdminSupportPage() {
  const [items, setItems] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) { if (active) { setError('Please sign in as an administrator.'); setLoading(false); } return; }
      const { data: admin, error: adminError } = await supabase.from('admin_users').select('user_id').eq('user_id', authData.user.id).maybeSingle();
      if (adminError || !admin) { if (active) { setError('Administrator access is required.'); setLoading(false); } return; }
      const { data, error: queryError } = await supabase.from('contact_requests').select('id, created_at, name, email, topic, message, status').order('created_at', { ascending: false }).limit(200);
      if (!active) return;
      if (queryError) setError('Could not load support requests. Please refresh.');
      else setItems((data || []) as SupportRequest[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  async function updateStatus(id: string, status: SupportRequest['status']) {
    setError('');
    const { error: updateError } = await supabase.from('contact_requests').update({ status }).eq('id', id);
    if (updateError) { setError('Could not update this request.'); return; }
    setItems((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  }

  return (
    <main className="min-h-screen radar-interior bg-[#f7f6f1] px-6 py-14 text-[#20251f]">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#deded4] pb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Administrator / Inbox</p>
            <h1 className="mt-3 text-4xl font-black sm:text-5xl">Support requests<span className="text-[#28734d]">.</span></h1>
            <p className="mt-3 text-sm text-[#686b62]">Private messages and privacy requests submitted through the website.</p>
          </div>
          <Link href="/admin" className="text-sm font-bold text-[#28734d] underline">Back to Admin</Link>
        </div>
        {error && <p role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {loading ? <p className="py-12 text-sm text-[#686b62]">Loading requests…</p> : items.length === 0 ? <div className="mt-8 border border-[#deded4] bg-white p-8 text-sm text-[#686b62]">No support requests yet.</div> : (
          <div className="mt-8 space-y-4">
            {items.map((item) => (
              <article key={item.id} className="border border-[#deded4] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">{item.topic}</p>
                    <h2 className="mt-2 text-xl font-bold">{item.name}</h2>
                    <a href={'mailto:' + item.email} className="mt-1 inline-block text-sm text-[#28734d] underline">{item.email}</a>
                    <p className="mt-2 text-xs text-[#92938a]">{dateLabel(item.created_at)}</p>
                  </div>
                  <select aria-label={'Status for request from ' + item.name} value={item.status} onChange={(event) => void updateStatus(item.id, event.target.value as SupportRequest['status'])} className="border border-[#deded4] bg-white px-3 py-2 text-sm">
                    <option value="new">New</option>
                    <option value="in_progress">In progress</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#555d56]">{item.message}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
