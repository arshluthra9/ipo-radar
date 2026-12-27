
'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { logError } from '@/lib/logger';

export default function LoginPage() {
  const router = useRouter();

  function getPostLoginPath() {
    const requested = new URLSearchParams(window.location.search).get('next');
    if (
      requested &&
      requested.startsWith('/') &&
      !requested.startsWith('//') &&
      !requested.startsWith('/\\')
    ) {
      return requested;
    }
    return '/dashboard';
  }

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage('');
    setError('');

    const normalizedEmail = email.trim();

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.push(getPostLoginPath());
          router.refresh();
        } else {
          setMessage(
            'Account created! Please check your email to confirm your account before signing in.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) throw error;

        router.push(getPostLoginPath());
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen radar-interior radar-login radar-content items-center justify-center bg-[#f7f6f1] px-5 py-12 text-[#20251f]">
      <div className="auth-shell grid w-full max-w-5xl overflow-hidden border border-[#deded4] bg-white md:grid-cols-2">
        <div className="auth-brand-panel flex flex-col justify-between bg-[#183b2b] p-8 text-white md:p-12">
          <Link href="/" className="text-2xl font-black tracking-tight">
            IPO<span className="text-[#64a77c]">RADAR</span>
          </Link>

          <div className="my-14">
            <p className="mb-4 text-xs font-bold uppercase tracking-[3px] text-[#85bd98]">
              Your investor workspace
            </p>

            <h1 className="text-4xl font-black leading-tight md:text-5xl">
              Research.
              <br />
              Understand.
              <br />
              Track.
            </h1>

            <p className="mt-6 max-w-sm text-sm leading-7 text-[#c6c9c1]">
              Follow IPO opportunities, organise your research and keep your
              investment information in one place.
            </p>
          </div>

          <p className="text-xs text-[#a6aaa1]">
            See the opportunity. Understand the risk.
          </p>
        </div>

        <div className="p-8 md:p-12">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
            Account access
          </p>

          <h2 className="mt-3 text-3xl font-black">
            {mode === 'login' ? 'Welcome back.' : 'Create your account.'}
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#686b62]">
            {mode === 'login'
              ? 'Sign in to access your personal investor workspace.'
              : 'Join IPO RADAR and organise your IPO research.'}
          </p>

          <div className="mt-8 grid grid-cols-2 border-b border-[#deded4]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setMessage('');
              }}
              aria-pressed={mode === 'login'}
              className={`border-b-2 py-3 text-sm font-bold ${
                mode === 'login'
                  ? 'border-[#28734d] text-[#28734d]'
                  : 'border-transparent text-[#999a91]'
              }`}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setMessage('');
              }}
              aria-pressed={mode === 'signup'}
              className={`border-b-2 py-3 text-sm font-bold ${
                mode === 'signup'
                  ? 'border-[#28734d] text-[#28734d]'
                  : 'border-transparent text-[#999a91]'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold"
              >
                Email address
              </label>

              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                disabled={loading}
                className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-semibold"
              >
                Password
              </label>

              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete={
                  mode === 'signup' ? 'new-password' : 'current-password'
                }
                minLength={mode === 'signup' ? 8 : 6}
                required
                disabled={loading}
                className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d] disabled:opacity-60"
              />

              {mode === 'signup' && (
                <p className="mt-2 text-xs text-[#686b62]">Use at least 8 characters for a new password.</p>
              )}

              <label className="mt-3 flex items-center gap-2 text-xs text-[#686b62]">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  disabled={loading}
                />
                Show password
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                aria-live="polite"
                className="border border-green-200 bg-green-50 p-3 text-sm text-green-800"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <p className="mt-7 text-center text-xs leading-6 text-[#999a91]">
            Your account is securely managed by Supabase Authentication.
          </p>

          <Link
            href="/"
            className="mt-6 block text-center text-sm font-semibold text-[#28734d] hover:underline"
          >
            ← Back to IPO RADAR
          </Link>
        </div>
      </div>
    </main>
  );
}
