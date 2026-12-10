'use client';

import { useState } from 'react';

type WatchItem = {
  company: string;
  issuePrice: string;
  market: string;
  note: string;
};

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [company, setCompany] = useState('');
  const [issuePrice, setIssuePrice] = useState('');
  const [market, setMarket] = useState('India');
  const [note, setNote] = useState('');

  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!company.trim()) return;

    setItems([
      ...items,
      {
        company: company.trim(),
        issuePrice,
        market,
        note,
      },
    ]);

    setCompany('');
    setIssuePrice('');
    setNote('');
    setMarket('India');
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Personal research list
          </p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            IPO Watchlist
          </h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Keep interesting IPOs in one place. Track companies you want to
            research before making an investment decision.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <section className="border border-[#deded4] bg-white p-6">
            <p className="mb-6 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Add to watchlist
            </p>

            <form onSubmit={addItem} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Company / IPO name
                </label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Enter company name"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Market
                </label>
                <select
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                >
                  <option>India</option>
                  <option>United States</option>
                  <option>United Kingdom</option>
                  <option>Other Global</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Issue price (optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={issuePrice}
                  onChange={(e) => setIssuePrice(e.target.value)}
                  placeholder="e.g. 150"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Research notes
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What do you want to check about this IPO?"
                  rows={4}
                  className="w-full resize-none border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
              >
                + Add to watchlist
              </button>
            </form>
          </section>

          <section className="border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Saved companies
                </p>
                <h2 className="mt-2 text-2xl font-bold">Your watchlist</h2>
              </div>
              <span className="text-sm text-[#686b62]">
                {items.length} saved
              </span>
            </div>

            {items.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">Your watchlist is empty</p>
                <p className="mt-2 text-sm text-[#686b62]">
                  Add an IPO to begin building your research list.
                </p>
              </div>
            ) : (
              <div className="space-y-0">
                {items.map((item, index) => (
                  <div
                    key={`${item.company}-${index}`}
                    className="flex flex-col justify-between gap-4 border-b border-[#eeeDE5] py-5 sm:flex-row sm:items-start"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-bold">{item.company}</h3>
                        <span className="border border-[#deded4] px-2 py-1 text-xs text-[#686b62]">
                          {item.market}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-[#686b62]">
                        {item.issuePrice
                          ? `Issue price: ₹${item.issuePrice}`
                          : 'Issue price not added'}
                      </p>

                      {item.note && (
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#686b62]">
                          {item.note}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() =>
                        setItems(items.filter((_, i) => i !== index))
                      }
                      className="self-start text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          Watchlist entries are currently temporary and reset when the page is
          refreshed. Account-based saving will be connected later.
        </p>
      </div>
    </main>
  );
}
