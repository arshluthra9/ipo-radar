
'use client';

import { useState } from 'react';

export default function CalendarPage() {
  const [market, setMarket] = useState('India');
  const [status, setStatus] = useState('All');

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          <span>IPO RADAR</span>
          <span className="text-[#aaa99e]">/</span>
          <span>Market calendar</span>
        </div>

        <div className="mt-7 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-5xl font-semibold tracking-[-2px] sm:text-6xl">
              IPO Calendar<span className="text-[#28734d]">.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Stay ahead of the public markets. Explore upcoming offerings,
              ongoing subscriptions and recently listed companies.
            </p>
          </div>

          <div className="border-l-2 border-[#28734d] pl-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              Calendar coverage
            </p>
            <p className="mt-2 text-2xl font-semibold">India + Global</p>
          </div>
        </div>

        <div className="mt-14 border-y border-[#deded4] py-7">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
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

            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
                IPO status
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['All', 'Upcoming', 'Ongoing', 'Listed'].map((item) => (
                  <button
                    key={item}
                    onClick={() => setStatus(item)}
                    className={`border px-4 py-3 text-xs font-semibold transition ${
                      status === item
                        ? 'border-[#20251f] bg-[#20251f] text-white'
                        : 'border-[#d2d2c7] text-[#686b62] hover:border-[#20251f]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">
                {market} market
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                {status === 'All' ? 'All IPO activity' : `${status} IPOs`}
              </h2>
            </div>
            <span className="border border-[#deded4] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#77796f]">
              Data feed pending
            </span>
          </div>

          <div className="mt-7 overflow-x-auto border-y border-[#d8d8cc]">
            <div className="grid min-w-[650px] grid-cols-5 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.3px] text-[#77796f]">
              <span>Company</span>
              <span>Issue period</span>
              <span>Price band</span>
              <span>Issue size</span>
              <span>Status</span>
            </div>

            <div className="flex min-h-64 min-w-[650px] flex-col items-center justify-center border-t border-[#d8d8cc] px-5 text-center">
              <div className="text-3xl text-[#28734d]">↗</div>
              <h3 className="mt-4 text-xl font-semibold">
                Your IPO calendar is ready.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#77796f]">
                Verified {market} IPO listings will appear here when a reliable
                data source is connected. We won&apos;t invent company names, dates
                or prices.
              </p>
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[1.5px] text-[#a16b36]">
                Awaiting verified market data
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-6 border-t border-[#deded4] pt-8 sm:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              01 — Discover
            </p>
            <h3 className="mt-3 text-lg font-semibold">Upcoming IPOs</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Find companies preparing to enter the public market.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              02 — Follow
            </p>
            <h3 className="mt-3 text-lg font-semibold">Live subscriptions</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Follow subscription activity as verified updates become available.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#77796f]">
              03 — Review
            </p>
            <h3 className="mt-3 text-lg font-semibold">Recently listed</h3>
            <p className="mt-2 text-sm leading-6 text-[#77796f]">
              Review IPOs that have completed their market debut.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#deded4]">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-6 py-7 text-xs text-[#77796f]">
          <span className="font-bold text-[#20251f]">IPO RADAR</span>
          <span>Research. Understand. Track.</span>
          <span>Information only. Not investment advice.</span>
        </div>
      </footer>
    </main>
  );
}
