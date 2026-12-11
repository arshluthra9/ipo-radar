
'use client';

import { useState } from 'react';

export default function AnalyzerPage() {
  const [market, setMarket] = useState('India');
  const [company, setCompany] = useState('');
  const [issuePrice, setIssuePrice] = useState('');
  const [faceValue, setFaceValue] = useState('');
  const [lotSize, setLotSize] = useState('');
  const [gmp, setGmp] = useState('');

  const price = Number(issuePrice);
  const face = Number(faceValue);
  const lot = Number(lotSize);
  const premium = Number(gmp);

  const valid =
    company.trim() !== '' &&
    issuePrice !== '' &&
    faceValue !== '' &&
    lotSize !== '' &&
    gmp !== '' &&
    Number.isFinite(price) &&
    Number.isFinite(face) &&
    Number.isFinite(lot) &&
    Number.isFinite(premium) &&
    price > 0 &&
    face > 0 &&
    lot > 0;

  const estimatedListing = price + premium;
  const gainPercent = valid ? (premium / price) * 100 : 0;
  const investment = price * lot;
  const estimatedGain = premium * lot;

  const formatAmount = (amount: number) =>
    amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
          Research tools / Analyzer
        </p>

        <div className="mt-5 grid gap-12 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-1.8px] sm:text-6xl">
              IPO Analyzer
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Explore issue pricing, estimated listing scenarios and potential
              gains using your own inputs.
            </p>

            <div className="mt-10 border-y border-[#deded4] py-8">
              <label className="text-xs font-bold uppercase tracking-wider text-[#686b62]">
                Market
              </label>

              <div className="mt-3 flex gap-2">
                {['India', 'Global'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={market === item}
                    onClick={() => setMarket(item)}
                    className={`border px-5 py-3 text-sm font-semibold transition ${
                      market === item
                        ? 'border-[#28734d] bg-[#28734d] text-white'
                        : 'border-[#d0d0c5] hover:border-[#28734d]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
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
                    placeholder="Enter company name"
                    className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="issue-price"
                    className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                  >
                    Issue price per share
                  </label>
                  <input
                    id="issue-price"
                    type="number"
                    min="0.01"
                    step="any"
                    value={issuePrice}
                    onChange={(e) => setIssuePrice(e.target.value)}
                    placeholder="e.g. 100"
                    className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="face-value"
                    className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                  >
                    Face value
                  </label>
                  <input
                    id="face-value"
                    type="number"
                    min="0.01"
                    step="any"
                    value={faceValue}
                    onChange={(e) => setFaceValue(e.target.value)}
                    placeholder="e.g. 10"
                    className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lot-size"
                    className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                  >
                    Lot size (shares)
                  </label>
                  <input
                    id="lot-size"
                    type="number"
                    min="1"
                    step="1"
                    value={lotSize}
                    onChange={(e) => setLotSize(e.target.value)}
                    placeholder="e.g. 100"
                    className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gmp"
                    className="text-xs font-bold uppercase tracking-wider text-[#686b62]"
                  >
                    GMP per share
                  </label>
                  <input
                    id="gmp"
                    type="number"
                    step="any"
                    value={gmp}
                    onChange={(e) => setGmp(e.target.value)}
                    placeholder="Can be positive or negative"
                    className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                </div>
              </div>

              <p className="mt-5 text-xs leading-6 text-[#77796f]">
                Face value is shown as an IPO detail. It does not affect the
                estimated listing price or GMP calculation.
              </p>
            </div>

            <p className="mt-5 text-xs leading-6 text-[#77796f]">
              Enter verified issue details and an independently sourced GMP.
              GMP is unofficial, can change quickly and does not guarantee
              listing performance.
            </p>
          </div>

          <aside className="h-fit border border-[#deded4] bg-[#eeede6] p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Your calculation
            </p>

            <h2 className="mt-3 text-2xl font-semibold">
              {company.trim() || 'IPO overview'}
            </h2>

            <p className="mt-1 text-xs text-[#77796f]">
              {market} market · Based on your inputs
            </p>

            <div className="mt-8 space-y-5 border-y border-[#d4d4c9] py-6">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-[#77796f]">Estimated listing price</span>
                <strong>
                  {valid ? formatAmount(estimatedListing) : '—'}
                </strong>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-[#77796f]">GMP indication</span>
                <strong>
                  {valid
                    ? `${gainPercent > 0 ? '+' : ''}${gainPercent.toFixed(2)}%`
                    : '—'}
                </strong>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-[#77796f]">Investment per lot</span>
                <strong>
                  {valid ? formatAmount(investment) : '—'}
                </strong>
              </div>
            </div>

            <div className="mt-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#77796f]">
                Estimated gain / loss per lot
              </p>

              <p
                className={`mt-2 text-4xl font-semibold tracking-tight ${
                  estimatedGain < 0 ? 'text-[#a16b36]' : 'text-[#28734d]'
                }`}
              >
                {valid
                  ? `${estimatedGain > 0 ? '+' : estimatedGain < 0 ? '−' : ''}${formatAmount(Math.abs(estimatedGain))}`
                  : '—'}
              </p>

              <p className="mt-3 text-xs leading-5 text-[#77796f]">
                Illustrative estimate only. Actual listing price, charges,
                taxes and market conditions may differ.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
