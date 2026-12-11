
'use client';

import { useState } from 'react';

type Holding = {
  company: string;
  shares: number;
  buyPrice: number;
  currentPrice: number;
};

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [company, setCompany] = useState('');
  const [shares, setShares] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');

  const invested = holdings.reduce(
    (sum, item) => sum + item.shares * item.buyPrice,
    0
  );

  const currentValue = holdings.reduce(
    (sum, item) => sum + item.shares * item.currentPrice,
    0
  );

  const profitLoss = currentValue - invested;

  function addHolding(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!company.trim() || !shares || !buyPrice || !currentPrice) return;

    setHoldings([
      ...holdings,
      {
        company: company.trim(),
        shares: Number(shares),
        buyPrice: Number(buyPrice),
        currentPrice: Number(currentPrice),
      },
    ]);

    setCompany('');
    setShares('');
    setBuyPrice('');
    setCurrentPrice('');
  }

  function removeHolding(index: number) {
    setHoldings(holdings.filter((_, i) => i !== index));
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
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
              >
                + Add to portfolio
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

            {holdings.length === 0 ? (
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
                    {holdings.map((item, index) => {
                      const investedAmount = item.shares * item.buyPrice;
                      const value = item.shares * item.currentPrice;
                      const gain = value - investedAmount;

                      return (
                        <tr
                          key={`${item.company}-${index}`}
                          className="border-b border-[#eeeDE5]"
                        >
                          <td className="py-4 font-bold">{item.company}</td>
                          <td className="py-4">{item.shares}</td>
                          <td className="py-4">₹{item.buyPrice}</td>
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
                              onClick={() => removeHolding(index)}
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
          Prices are entered manually. Portfolio data is currently stored only
          in this page&apos;s temporary state and will reset when you refresh.
          Database saving and live price updates will be added later. This tool
          is for tracking purposes, not investment advice.
        </p>
      </div>
    </main>
  );
}
