'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError || !data.session) {
        setError('This password reset link is invalid or has expired. Request a new link from the login page.');
      }
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError('Use at least 8 characters for your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage('Your password has been updated. You can now sign in with your new password.');
      setPassword('');
      setConfirmPassword('');
      await supabase.auth.signOut();
    } catch {
      setError('We could not update your password. The reset link may have expired; request a new one and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-16 text-[#20251f]">
      <section className="mx-auto max-w-md border border-[#deded4] bg-white p-7 sm:p-10">
        <Link href="/" className="text-xl font-black tracking-tight">IPO<span className="text-[#28734d]">RADAR</span></Link>
        <p className="mt-10 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Account security</p>
        <h1 className="mt-3 text-3xl font-semibold">Set a new password</h1>
        <p className="mt-3 text-sm leading-6 text-[#686b62]">Choose a new password for your IPO RADAR account.</p>
        {!ready ? (
          <p className="mt-8 text-sm text-[#77796f]">Checking your reset link…</p>
        ) : message ? (
          <div role="status" className="mt-8 border border-[#cbdccc] bg-[#f1f7f1] p-4 text-sm leading-6 text-[#24583a]">{message}<Link href="/login" className="mt-4 block font-bold underline">Return to login ↗</Link></div>
        ) : error && !password ? (
          <div role="alert" className="mt-8 border border-[#e1c8bd] bg-[#fbf1ed] p-4 text-sm leading-6 text-[#8b4935]">{error}<Link href="/login" className="mt-4 block font-bold underline">Return to login and request a new link ↗</Link></div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#686b62]">New password
              <input type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={8} autoComplete="new-password" required disabled={loading} className="mt-2 w-full border border-[#d8d8cc] px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#686b62]">Confirm new password
              <input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} minLength={8} autoComplete="new-password" required disabled={loading} className="mt-2 w-full border border-[#d8d8cc] px-4 py-3 text-sm outline-none focus:border-[#28734d]" />
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading} className="w-full bg-[#28734d] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{loading ? 'Updating password…' : 'Update password'}</button>
          </form>
        )}
        <p className="mt-8 text-xs text-[#92938a]">Use a unique password you do not use on other websites.</p>
      </section>
    </main>
  );
}
