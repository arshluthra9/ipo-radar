'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Your passwords do not match.');
      return;
    }

    setMessage(
      'Signup interface is ready. Account creation will be enabled after authentication is connected.'
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f1] px-5 py-14 text-[#20251f]">
      <div className="grid w-full max-w-5xl overflow-hidden border border-[#deded4] bg-white md:grid-cols-2">
        <div className="flex flex-col justify-between bg-[#20251f] p-9 text-white md:p-12">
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
              <label className="mb-2 block text-sm font-semibold">
                Full name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>
              <input
                required
                minLength={8}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Confirm password
              </label>
              <input
                required
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter password again"
                className="w-full border border-[#deded4] bg-[#fbfbf8] px-4 py-3 text-sm outline-none focus:border-[#28734d]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#77786f]">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="accent-[#28734d]"
              />
              Show passwords
            </label>

            {message && (
              <div className="border border-[#deded4] bg-[#f7f6f1] p-3 text-sm leading-6">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#28734d] py-4 text-sm font-bold text-white transition hover:bg-[#1e5c3c]"
            >
              Create account →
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
            Account registration is a visual preview for now. No account is
            created and no information is stored until authentication is
            connected.
          </p>
        </div>
      </div>
    </main>
  );
}
