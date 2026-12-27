
'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function SignupPage() {
  const router = useRouter();
  function getPostSignupPath() {
    const requested = new URLSearchParams(window.location.search).get('next');
    if (requested && requested.startsWith('/') && !requested.startsWith('//') && !requested.startsWith('/\\')) {
      return requested;
    }
    return '/dashboard';
  }


  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setMessage('');
    setError('');

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) throw error;

      if (data.session) {
        router.push(getPostSignupPath());
        router.refresh();
      } else {
        setMessage(
          'Account created successfully! Please check your email and confirm your account before signing in.'
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen radar-interior radar-signup radar-content items-center justify-center bg-[#f7f6f1] px-5 py-14 text-[#20251f]">
      <div className="auth-shell grid w-full max-w-5xl overflow-hidden border border-[#deded4] bg-white md:grid-cols-2">
        <div className="auth-brand-panel flex flex-col justify-between bg-[#183b2b] p-9 text-white md:p-12">
          <div>
            <Link href="/" className="text-2xl font-black tracking-tight">
              IPO<span className="text-[#65a77e]">RADAR</span>
            </Link>

            <p className="mt-16 text-xs font-bold uppercase tracking-[3px] text-[#85bd99]">
              Start researching
            </p>

            <h1 className="mt-5 text-4xl font-black leading-tight md:text-5xl">
              Make informed IPO decisions.
            </h1>

            <p className="mt-6 max-w-sm leading-7 text-[#c2c8bf]">
              Create your account to build a watchlist, track investments and
              organise your IPO research.
            </p>
          </div>

          <p className="mt-16 text-xs text-[#9ba49a]">
            See the opportunity. Understand the risk.
          </p>
        </div>

        <div className="p-8 md:p-12">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
            Create account
          </p>

          <h2 className="mt-3 text-3xl font-black">Join IPO RADAR</h2>

          <p className="mt-2 text-sm text-[#77786f]">
            Enter your details to get started.
          </p>

          <form onSubmit={handleSignup} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-2 block text-sm font-semibold"
              >
                Full name
              </label>
              <input
                id="signup-name"
                required
                maxLength={100}
                autoComplete="name"
                disabled={loading}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-2 block text-sm font-semibold"
              >
                Email address
              </label>
              <input
                id="signup-email"
                required
                type="email"
                autoComplete="email"
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-2 block text-sm font-semibold"
              >
                Password
              </label>
              <input
                id="signup-password"
                required
                minLength={8}
                autoComplete="new-password"
                type={showPassword ? 'text' : 'password'}
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-2 block text-sm font-semibold"
              >
                Confirm password
              </label>
              <input
                id="signup-confirm-password"
                required
                minLength={8}
                autoComplete="new-password"
                type={showPassword ? 'text' : 'password'}
                disabled={loading}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter password again"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d] disabled:opacity-60"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#77786f]">
              <input
                type="checkbox"
                checked={showPassword}
                disabled={loading}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="accent-[#28734d]"
              />
              Show passwords
            </label>

            {error && (
              <div
                role="alert"
                className="border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                role="status"
                aria-live="polite"
                className="border border-green-200 bg-green-50 p-3 text-sm leading-6 text-green-800"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#28734d] py-4 text-sm font-bold text-white transition hover:bg-[#1e5c3c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create account →'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#77786f]">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-bold text-[#28734d] hover:underline"
            >
              Log in
            </Link>
          </p>

          <p className="mt-6 text-center text-xs leading-5 text-[#92938a]">
            Your account is securely managed by Supabase Authentication.
          </p>
        </div>
      </div>
    </main>
  );
}
