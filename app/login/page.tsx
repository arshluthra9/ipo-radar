'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    alert(
      'Authentication will be connected when the Supabase backend is ready.'
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f1] px-5 py-12 text-[#20251f]">
      <div className="grid w-full max-w-5xl overflow-hidden border border-[#deded4] bg-white md:grid-cols-2">
        <div className="flex flex-col justify-between bg-[#20251f] p-8 text-white md:p-12">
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
              onClick={() => setMode('login')}
              className={`border-b-2 py-3 text-sm font-bold ${
                mode === 'login'
                  ? 'border-[#28734d] text-[#28734d]'
                  : 'border-transparent text-[#999a91]'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setMode('signup')}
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
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                minLength={6}
                required
                className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
              />
              <label className="mt-3 flex items-center gap-2 text-xs text-[#686b62]">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                />
                Show password
              </label>
            </div>

            {mode === 'login' && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() =>
                    alert(
                      'Password reset will be available after authentication is connected.'
                    )
                  }
                  className="text-xs font-semibold text-[#28734d] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
            >
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-7 text-center text-xs leading-6 text-[#999a91]">
            Authentication is not connected yet. This form is a frontend preview
            and does not create accounts or sign users in.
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