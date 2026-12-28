
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const quickLinks = [
  { label: 'IPO Calendar', href: '/calendar' },
  { label: 'GMP Tracker', href: '/gmp' },
  { label: 'My Watchlist', href: '/watchlist' },
  { label: 'My Portfolio', href: '/portfolio' },
  { label: 'IPO Analyzer', href: '/analyzer' },
  { label: 'Allotment Information', href: '/allotment' },
];

const formatINR = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;

export default function DashboardPage() {
  const [watchlistCount, setWatchlistCount] = useState('—');
  const [portfolioValue, setPortfolioValue] = useState('—');
  const [holdingsCount, setHoldingsCount] = useState('—');
  const [profitLoss, setProfitLoss] = useState('—');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError('Please sign in to view your dashboard.');
        setLoading(false);
        return;
      }

      const [watchlistResult, portfolioResult] = await Promise.all([
        supabase
          .from('watchlist')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id),

        supabase
          .from('portfolio')
          .select('shares, buy_price, current_price')
          .eq('user_id', user.id),
      ]);

      if (watchlistResult.error || portfolioResult.error) {
        setError('Unable to load all dashboard statistics. Please refresh.');
      } else {
        setWatchlistCount(String(watchlistResult.count ?? 0));

        const holdings = portfolioResult.data || [];
        setHoldingsCount(String(holdings.length));

        const invested = holdings.reduce(
          (sum, item) =>
            sum + Number(item.shares) * Number(item.buy_price),
          0
        );

        const value = holdings.reduce(
          (sum, item) =>
            sum + Number(item.shares) * Number(item.current_price),
          0
        );

        setPortfolioValue(formatINR(value));

        const gain = value - invested;

        setProfitLoss(
          `${gain > 0 ? '+' : gain < 0 ? '−' : ''}${formatINR(Math.abs(gain))}`
        );
      }

      setLoading(false);
    }

    loadDashboard();
  }, []);

  const stats = [
    {
      label: 'Watchlist',
      value: loading ? '...' : watchlistCount,
      note: 'IPOs being tracked',
    },
    {
      label: 'Applications',
      value: 'Not tracked',
      note: 'Personal application tracking not available yet',
    },
    {
      label: 'Portfolio value',
      value: loading ? '...' : portfolioValue,
      note: 'Based on manually entered prices',
    },
    {
      label: 'Total gain / loss',
      value: loading ? '...' : profitLoss,
      note: 'Calculated from your portfolio entries',
    },
  ];

  return (
    <main className="min-h-screen radar-interior radar-dashboard bg-[#f5f5ef] px-4 py-9 text-[#17271f] sm:px-5 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              Your workspace
            </p>
            <h1 className="text-4xl font-black tracking-tight md:text-5xl">
              Investor Dashboard
            </h1>
            <p className="mt-3 max-w-xl text-[#77786f]">
              Your IPO activity, investments and research in one place.
            </p>
          </div>

          <Link
            href="/explorer"
            className="bg-[#28734d] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1e5c3c]"
          >
            Explore IPOs →
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-7 border border-[#d9b6a7] bg-[#f6ebe5] p-4 text-sm text-[#8b4935]"
          >
            {error}
          </div>
        )}

        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="group min-w-0 border border-[#deded4] bg-white p-5 transition duration-200 sm:p-6 hover:-translate-y-0.5 hover:border-[#b9cbbd] hover:shadow-sm"
            >
              <p className="text-sm font-medium text-[#77786f]">
                {stat.label}
              </p>
              <p className="mt-4 text-2xl font-black sm:text-3xl">
                {loading && stat.label !== 'Portfolio holdings' ? <span className="inline-block h-8 w-16 animate-pulse rounded bg-[#e8e7df] align-middle" aria-label="Loading statistic" /> : stat.value}
              </p>
              <p className="mt-2 text-xs leading-5 text-[#92938a]">
                {stat.note}
              </p>
              {stat.label === 'Applications' && (
                <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[#92938a]">
                  Feature pending
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="min-w-0 border border-[#deded4] bg-white p-5 shadow-[0_1px_2px_rgba(32,37,31,0.03)] sm:p-7 lg:col-span-2">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                Activity
              </p>
              <h2 className="mt-2 text-2xl font-black">
                Your account overview
              </h2>
            </div>

            <div className="border-l-2 border-[#28734d] bg-[#f7f6f1] p-5">
              <h3 className="font-bold">
                Your investment workspace is connected
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#77786f]">
                Your watchlist and portfolio summaries are loaded from your
                account. Add or update your entries to keep this overview
                current.
              </p>
            </div>

            <p className="mt-6 text-xs leading-6 text-[#92938a]">
              Portfolio prices are manually entered. Applications and a
              detailed activity history are not yet tracked.
            </p>
          </section>

          <section className="min-w-0 border border-[#deded4] bg-white p-5 shadow-[0_1px_2px_rgba(32,37,31,0.03)] sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Quick access
            </p>
            <h2 className="mb-6 mt-2 text-2xl font-black">Your tools</h2>

            <div className="space-y-3">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between border-b border-[#e9e9e1] py-3 text-sm font-semibold transition hover:text-[#28734d]"
                >
                  {item.label}
                  <span>→</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-8 border border-[#deded4] bg-[#eeeee6] p-6">
          <p className="text-sm font-bold">A note about your data</p>
          <p className="mt-2 text-sm leading-6 text-[#77786f]">
            Dashboard figures are calculated from your saved account data.
            Portfolio values use manually entered prices and are estimates,
            not live market valuations.
          </p>
        </div>
      </div>
    </main>
  );
}
