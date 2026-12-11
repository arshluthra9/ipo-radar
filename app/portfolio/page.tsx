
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

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [company, setCompany] = useState('');
  const [shares, setShares] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

      const { data, error: fetchError } = await supabase
        .from('portfolio')
        .select('id, company_name, shares, buy_price, current_price')
        .eq('user_id', user.id);

      if (fetchError) {
        setError(fetchError.message);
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

  async function addHolding(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (
      !company.trim() ||
      !shares ||
      !buyPrice ||
      currentPrice === '' ||
      Number(shares) <= 0 ||
      Number(buyPrice) <= 0 ||
      Number(currentPrice) < 0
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
        shares: Number(shares),
        buy_price: Number(buyPrice),
        current_price: Number(currentPrice),
      })
      .select('id, company_name, shares, buy_price, current_price')
      .single();

    if (insertError) {
      setError(insertError.message);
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

    const { error: deleteError } = await supabase
      .from('portfolio')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setHoldings((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Investor workspace
          </p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            My Portfolio
          </h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Track your IPO investments, monitor performance and understand your
            overall position.
          </p>
        </div>

        <div className="mb-10 grid gap-4 md:grid-cols-3">
          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Total invested</p>
            <p className="mt-3 text-3xl font-bold">
              ₹{invested.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Current value</p>
            <p className="mt-3 text-3xl font-bold">
              ₹{currentValue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Total profit / loss</p>
            <p
              className={`mt-3 text-3xl font-bold ${
                profitLoss >= 0 ? 'text-[#28734d]' : 'text-red-600'
              }`}
            >
              {profitLoss >= 0 ? '+' : '-'}₹
              {Math.abs(profitLoss).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr]">
          <section className="border border-[#deded4] bg-white p-6">
            <p className="mb-6 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Add investment
            </p>

            <form onSubmit={addHolding} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Company / IPO name
                </label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Company Limited"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Number of shares
                </label>
                <input
                  type="number"
                  min="1"
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  placeholder="e.g. 20"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Average buying price (₹)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="e.g. 150"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Current price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={currentPrice}
                  onChange={(e) => setCurrentPrice(e.target.value)}
                  placeholder="Enter latest price manually"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e] disabled:opacity-60"
              >
                {saving ? 'Saving...' : '+ Add to portfolio'}
              </button>
            </form>
          </section>

          <section className="border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Holdings
                </p>
                <h2 className="mt-2 text-2xl font-bold">Your investments</h2>
              </div>
              <span className="text-sm text-[#686b62]">
                {holdings.length} holdings
              </span>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-[#686b62]">
                Loading your portfolio...
              </div>
            ) : holdings.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">No investments added yet</p>
                <p className="mt-2 text-sm text-[#686b62]">
                  Add your first holding to start tracking your portfolio.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#deded4] text-xs uppercase text-[#686b62]">
                      <th className="py-3">Investment</th>
                      <th className="py-3">Shares</th>
                      <th className="py-3">Buy price</th>
                      <th className="py-3">Current value</th>
                      <th className="py-3">P/L</th>
                      <th className="py-3"> </th>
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
                          className="border-b border-[#eeeDE5]"
                        >
                          <td className="py-4 font-bold">
                            {item.company_name}
                          </td>
                          <td className="py-4">{item.shares}</td>
                          <td className="py-4">₹{item.buy_price}</td>
                          <td className="py-4">
                            ₹{value.toLocaleString('en-IN')}
                          </td>
                          <td
                            className={`py-4 font-semibold ${
                              gain >= 0 ? 'text-[#28734d]' : 'text-red-600'
                            }`}
                          >
                            {gain >= 0 ? '+' : '-'}₹
                            {Math.abs(gain).toLocaleString('en-IN')}
                          </td>
                          <td className="py-4">
                            <button
                              type="button"
                              onClick={() => removeHolding(item.id)}
                              className="text-xs font-semibold text-red-600 hover:underline"
                            >
                              Remove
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

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          Prices are entered manually. Your holdings are saved to your account
          in Supabase. Current prices are not automatically updated. This tool
          is for tracking purposes, not investment advice.
        </p>
      </div>
    </main>
  );
}
