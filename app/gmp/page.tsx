'use client';

import { useState } from 'react';

export default function GMPPage() {
  const [market, setMarket] = useState('India');

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          Research desk / Grey market
        </p>

        <div className="mt-7 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">
              GMP Tracker<span className="text-[#28734d]">.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Follow unofficial grey market premium indications for IPOs.
              Understand market sentiment before making your own assessment.
            </p>
          </div>

          <div className="border-l-2 border-[#28734d] pl-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              Tracking coverage
            </p>
            <p className="mt-2 text-2xl font-semibold">India focused</p>
          </div>
        </div>

        <div className="mt-12 border-y border-[#deded4] py-7">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
            Select market
          </p>
          <div className="mt-3 flex gap-2">
            {['India', 'Global'].map((item) => (
              <button
                key={item}
                onClick={() => setMarket(item)}
                className={`border px-5 py-3 text-sm font-semibold transition ${
                  market === item
                    ? 'border-[#28734d] bg-[#28734d] text-white'
                    : 'border-[#d2d2c7] hover:border-[#28734d]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">
                Market intelligence
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                {market === 'India' ? 'Indian IPO GMP' : 'Global IPO sentiment'}
              </h2>
            </div>
            <span className="border border-[#deded4] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#77796f]">
              Data source pending
            </span>
          </div>

          <div className="mt-7 overflow-x-auto border-y border-[#d8d8cc]">
            <div className="grid min-w-[650px] grid-cols-5 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f]">
              <span>Company</span>
              <span>Issue price</span>
              <span>GMP</span>
              <span>Est. gain</span>
              <span>Updated</span>
            </div>

            <div className="flex min-h-64 min-w-[650px] flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
              <div className="text-3xl text-[#28734d]">↗</div>
              <h3 className="mt-4 text-xl font-semibold">
                {market === 'India'
                  ? 'Your GMP watchlist is ready.'
                  : 'Global GMP data is not standardized.'}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#77796f]">
                {market === 'India'
                  ? 'Verified and timestamped grey market indications will appear here once a reliable data source is connected.'
                  : 'Grey market premium tracking varies across countries. We will only display comparable data when a reliable source is available.'}
              </p>
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[1.5px] text-[#a16b36]">
                Awaiting verified data
              </p>
            </div>
          </div>
        </section>

        <div className="mt-12 border-l-2 border-[#a16b36] bg-[#efede5] p-6">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#a16b36]">
            Important market note
          </p>
          <h3 className="mt-3 text-lg font-semibold">
            GMP is unofficial. Treat it carefully.
          </h3>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-[#686b62]">
            Grey market premiums are based on unofficial transactions and
            sentiment. They are not exchange-traded prices, guaranteed listing
            gains or reliable predictions. Actual listing performance can be
            very different.
          </p>
        </div>

        <div className="mt-12 grid gap-6 border-t border-[#deded4] pt-8 sm:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              01 — Observe
            </p>
            <h3 className="mt-3 text-lg font-semibold">Track GMP</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Follow unofficial premium indications with update timestamps.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              02 — Compare
            </p>
            <h3 className="mt-3 text-lg font-semibold">Estimate sentiment</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Compare market indications with the IPO issue price.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              03 — Understand
            </p>
            <h3 className="mt-3 text-lg font-semibold">Know the risk</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Never treat GMP as a promise of listing performance.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#deded4]">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-6 py-7 text-xs text-[#77796f]">
          <span className="font-bold text-[#20251f]">IPO RADAR</span>
          <span>Research. Understand. Track.</span>
          <span>Unofficial information. Not investment advice.</span>
        </div>
      </footer>
    </main>
  );
}
