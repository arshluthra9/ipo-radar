
'use client';

import { useState, type FormEvent } from 'react';

type WatchItem = {
  id: string;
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
  const [error, setError] = useState('');

  function addItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    const trimmedCompany = company.trim();
    const trimmedPrice = issuePrice.trim();

    if (!trimmedCompany) {
      setError('Please enter a company or IPO name.');
      return;
    }

    if (
      trimmedPrice &&
      (!Number.isFinite(Number(trimmedPrice)) || Number(trimmedPrice) < 0)
    ) {
      setError('Please enter a valid issue price.');
      return;
    }

    const newItem: WatchItem = {
      id: crypto.randomUUID(),
      company: trimmedCompany,
      issuePrice: trimmedPrice,
      market,
      note: note.trim(),
    };

    setItems((current) => [...current, newItem]);

    setCompany('');
    setIssuePrice('');
    setNote('');
    setMarket('India');
  }

  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function clearWatchlist() {
    setItems([]);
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
                <label
                  htmlFor="company"
                  className="mb-2 block text-sm font-semibold"
                >
                  Company / IPO name
                </label>

                <input
                  id="company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Enter company name"
                  maxLength={100}
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="market"
                  className="mb-2 block text-sm font-semibold"
                >
                  Market
                </label>

                <select
                  id="market"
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
                <label
                  htmlFor="issuePrice"
                  className="mb-2 block text-sm font-semibold"
                >
                  Issue price (optional)
                </label>

                <input
                  id="issuePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={issuePrice}
                  onChange={(e) => setIssuePrice(e.target.value)}
                  placeholder="e.g. 150"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />

                <p className="mt-1 text-xs text-[#77796f]">
                  Enter the price in the currency used by that market.
                </p>
              </div>

              <div>
                <label
                  htmlFor="note"
                  className="mb-2 block text-sm font-semibold"
                >
                  Research notes
                </label>

                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What do you want to check about this IPO?"
                  rows={4}
                  maxLength={1000}
                  className="w-full resize-none border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />

                <p className="mt-1 text-right text-xs text-[#77796f]">
                  {note.length}/1000
                </p>
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
              >
                + Add to watchlist
              </button>
            </form>
          </section>

          <section className="border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Saved companies
                </p>

                <h2 className="mt-2 text-2xl font-bold">
                  Your watchlist
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm text-[#686b62]">
                  {items.length} {items.length === 1 ? 'saved' : 'saved'}
                </span>

                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={clearWatchlist}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            {items.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">
                  Your watchlist is empty
                </p>

                <p className="mt-2 text-sm text-[#686b62]">
                  Add an IPO to begin building your research list.
                </p>
              </div>
            ) : (
              <div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 border-b border-[#eeeDE5] py-5 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="break-words text-lg font-bold">
                          {item.company}
                        </h3>

                        <span className="border border-[#deded4] px-2 py-1 text-xs text-[#686b62]">
                          {item.market}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-[#686b62]">
                        {item.issuePrice
                          ? `Issue price: ${item.issuePrice}`
                          : 'Issue price not added'}
                      </p>

                      {item.note && (
                        <p className="mt-3 max-w-xl whitespace-pre-wrap break-words text-sm leading-6 text-[#686b62]">
                          {item.note}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="self-start text-xs font-semibold text-red-600 hover:underline"
                      aria-label={`Remove ${item.company} from watchlist`}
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
