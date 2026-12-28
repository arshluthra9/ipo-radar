
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';

type Holding = {
  id: string;
  company_name: string;
  shares: number;
  buy_price: number;
  current_price: number;
};

const formatINR = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [userId, setUserId] = useState('');
  const [company, setCompany] = useState('');
  const [shares, setShares] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPortfolio() {
      setLoading(true);
      setError('');

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError('Please sign in to view your portfolio.');
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const { data, error: fetchError } = await supabase
        .from('portfolio')
        .select('id, company_name, shares, buy_price, current_price')
        .eq('user_id', user.id);

      if (fetchError) {
        setError('Unable to load your portfolio. Please try again.');
      } else {
        setHoldings((data || []) as Holding[]);
      }

      setLoading(false);
    }

    loadPortfolio();
  }, []);

  const invested = holdings.reduce(
    (sum, item) => sum + Number(item.shares) * Number(item.buy_price),
    0
  );

  const currentValue = holdings.reduce(
    (sum, item) => sum + Number(item.shares) * Number(item.current_price),
    0
  );

  const profitLoss = currentValue - invested;
  const returnPercent = invested > 0 ? (profitLoss / invested) * 100 : 0;

  async function addHolding(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    const shareCount = Number(shares);
    const purchasePrice = Number(buyPrice);
    const marketPrice = Number(currentPrice);

    if (
      !company.trim() ||
      !Number.isFinite(shareCount) ||
      !Number.isFinite(purchasePrice) ||
      !Number.isFinite(marketPrice) ||
      shareCount <= 0 ||
      purchasePrice <= 0 ||
      marketPrice < 0
    ) {
      setError('Please enter valid investment details.');
      return;
    }

    setSaving(true);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError('Your session has expired. Please sign in again.');
      setSaving(false);
      return;
    }

    const { data, error: insertError } = await supabase
      .from('portfolio')
      .insert({
        user_id: user.id,
        company_name: company.trim(),
        shares: shareCount,
        buy_price: purchasePrice,
        current_price: marketPrice,
      })
      .select('id, company_name, shares, buy_price, current_price')
      .single();

    if (insertError) {
      setError('Unable to save this holding. Please try again.');
    } else if (data) {
      setHoldings((previous) => [...previous, data as Holding]);
      setCompany('');
      setShares('');
      setBuyPrice('');
      setCurrentPrice('');
    }

    setSaving(false);
  }

  async function removeHolding(id: string) {
    setError('');
    setRemovingId(id);

    const { error: deleteError } = await supabase
      .from('portfolio')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (deleteError) {
      setError('Unable to remove this holding. Please try again.');
    } else {
      setHoldings((previous) =>
        previous.filter((item) => item.id !== id)
      );
    }

    setRemovingId('');
  }

  return (
    <main className="min-h-screen radar-interior radar-portfolio bg-[#f5f5ef] px-6 py-14 text-[#17271f] sm:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="border-b border-[#deded4] pb-9">
          <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
            Investor workspace / Portfolio
          </p>

          <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-4xl font-semibold tracking-[-1.8px] sm:text-6xl">
                My Portfolio<span className="text-[#28734d]">.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#686b62]">
                Keep track of your IPO investments, monitor performance and
                understand your overall position.
              </p>
            </div>

            <div className="border-l-2 border-[#28734d] pl-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#77796f]">
                Holdings
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {holdings.length.toString().padStart(2, '0')}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="border border-[#deded4] bg-[#eeede6] p-6 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#77796f]">
              Total invested
            </p>
            <p className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              {formatINR(invested)}
            </p>
            <p className="mt-2 text-xs text-[#77796f]">
              Based on your recorded purchase prices
            </p>
          </div>

          <div className="border border-[#deded4] bg-[#eeede6] p-6 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#77796f]">
              Current value
            </p>
            <p className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              {formatINR(currentValue)}
            </p>
            <p className="mt-2 text-xs text-[#77796f]">
              Based on manually entered prices
            </p>
          </div>

          <div className="border border-[#deded4] bg-[#eeede6] p-6 sm:col-span-2 sm:p-7 lg:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#77796f]">
              Total profit / loss
            </p>
            <p
              className={`mt-4 text-2xl font-semibold tracking-tight sm:text-3xl ${
                profitLoss >= 0 ? 'text-[#28734d]' : 'text-[#a16b36]'
              }`}
            >
              {profitLoss > 0 ? '+' : profitLoss < 0 ? '−' : ''}
              {formatINR(Math.abs(profitLoss))}
            </p>
            <p className="mt-2 text-xs text-[#77796f]">
              {invested > 0
                ? `${returnPercent > 0 ? '+' : ''}${returnPercent.toFixed(2)}% overall return`
                : 'Return will appear after adding investments'}
            </p>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mt-7 border border-[#d9b6a7] bg-[#f6ebe5] p-4 text-sm text-[#8b4935]"
          >
            {error}
          </div>
        )}

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[0.85fr_1.5fr]">
          <section className="border border-[#deded4] p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Portfolio manager / 01
            </p>

            <h2 className="mt-3 text-2xl font-semibold">
              Add an investment
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Enter your purchase details and the latest price you want to
              track.
            </p>

            <form onSubmit={addHolding} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="company"
                  className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                >
                  Company / IPO name
                </label>
                <input
                  id="company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Company Limited"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="shares"
                  className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                >
                  Number of shares
                </label>
                <input
                  id="shares"
                  type="number"
                  min="1"
                  step="1"
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  placeholder="e.g. 20"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="buy-price"
                  className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                >
                  Average buying price (₹)
                </label>
                <input
                  id="buy-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="e.g. 150"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="current-price"
                  className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                >
                  Current price (₹)
                </label>
                <input
                  id="current-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={currentPrice}
                  onChange={(e) => setCurrentPrice(e.target.value)}
                  placeholder="Enter latest price manually"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#28734d] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving investment...' : '+ Add to portfolio'}
              </button>
            </form>
          </section>

          <section className="min-w-0 border border-[#deded4] p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#deded4] pb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Portfolio overview / 02
                </p>
                <h2 className="mt-3 text-2xl font-semibold">
                  Your investments
                </h2>
              </div>

              <span className="text-xs font-semibold text-[#77796f]">
                {holdings.length} {holdings.length === 1 ? 'holding' : 'holdings'}
              </span>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-[#686b62]">
                <div className="mx-auto max-w-2xl space-y-3" aria-label="Loading portfolio">
                  <div className="h-6 animate-pulse rounded bg-[#e8e7df]" />
                  <div className="h-16 animate-pulse rounded bg-[#e8e7df]" />
                  <div className="h-16 animate-pulse rounded bg-[#e8e7df]" />
                </div>
              </div>
            ) : holdings.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-xl font-semibold">
                  Your portfolio starts here.
                </p>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#77796f]">
                  No investments have been added yet. Use the form to record
                  your first holding.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3 md:hidden">
                {holdings.map((item) => {
                  const investedAmount = Number(item.shares) * Number(item.buy_price);
                  const value = Number(item.shares) * Number(item.current_price);
                  const gain = value - investedAmount;
                  return (
                    <article key={item.id} className="rounded-xl border border-[#dfe5dc] bg-[#fbfcf9] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 break-words font-semibold text-[#20392b]">{item.company_name}</h3>
                        <span className={`shrink-0 text-sm font-bold tabular-nums ${gain >= 0 ? 'text-[#28734d]' : 'text-[#a16b36]'}`}>
                          {gain > 0 ? '+' : gain < 0 ? '−' : ''}{formatINR(Math.abs(gain))}
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Shares</p><p className="mt-1 font-medium tabular-nums">{item.shares}</p></div>
                        <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Buy price</p><p className="mt-1 font-medium tabular-nums">{formatINR(Number(item.buy_price))}</p></div>
                        <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Current value</p><p className="mt-1 font-medium tabular-nums">{formatINR(value)}</p></div>
                        <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#89938b]">Invested</p><p className="mt-1 font-medium tabular-nums">{formatINR(investedAmount)}</p></div>
                      </div>
                      <button type="button" disabled={removingId === item.id} onClick={() => removeHolding(item.id)} className="mt-4 min-h-10 text-xs font-semibold text-[#a16b36] underline underline-offset-4 disabled:opacity-50">
                        {removingId === item.id ? 'Removing…' : 'Remove holding'}
                      </button>
                    </article>
                  );
                })}
              </div>
              <div className="mt-5 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#deded4] text-[10px] font-bold uppercase tracking-wider text-[#77796f]">
                      <th className="py-4 pr-4">Investment</th>
                      <th className="px-3 py-4">Shares</th>
                      <th className="px-3 py-4">Buy price</th>
                      <th className="px-3 py-4">Current value</th>
                      <th className="px-3 py-4">P/L</th>
                      <th className="py-4 pl-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {holdings.map((item) => {
                      const investedAmount =
                        Number(item.shares) * Number(item.buy_price);
                      const value =
                        Number(item.shares) * Number(item.current_price);
                      const gain = value - investedAmount;

                      return (
                        <tr
                          key={item.id}
                          className="border-b border-[#deded4] last:border-0"
                        >
                          <td className="py-5 pr-4 font-semibold">
                            {item.company_name}
                          </td>
                          <td className="px-3 py-5 tabular-nums">
                            {item.shares}
                          </td>
                          <td className="px-3 py-5 tabular-nums">
                            {formatINR(Number(item.buy_price))}
                          </td>
                          <td className="px-3 py-5 tabular-nums">
                            {formatINR(value)}
                          </td>
                          <td
                            className={`px-3 py-5 font-semibold tabular-nums ${
                              gain >= 0 ? 'text-[#28734d]' : 'text-[#a16b36]'
                            }`}
                          >
                            {gain > 0 ? '+' : gain < 0 ? '−' : ''}
                            {formatINR(Math.abs(gain))}
                          </td>
                          <td className="py-5 pl-3">
                            <button
                              type="button"
                              disabled={removingId === item.id}
                              onClick={() => removeHolding(item.id)}
                              className="text-xs font-semibold text-[#a16b36] hover:underline disabled:opacity-50"
                            >
                              {removingId === item.id ? 'Removing...' : 'Remove'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <p className="mt-9 border-t border-[#deded4] pt-6 text-xs leading-6 text-[#77796f]">
          Prices are entered manually and are not automatically updated.
          Portfolio figures are estimates based on your inputs. This tool is
          for tracking purposes and is not investment advice.
        </p>
      </div>
    </main>
  );
}
