
'use client';

import { useState } from 'react';

export default function Home() {
  const [activeTab, setActiveTab] = useState('Upcoming');

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1.4fr_0.6fr] lg:py-28">
        <div>
          <div className="mb-7 flex items-center gap-3 text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
            <span className="h-px w-8 bg-[#28734d]" />
            The IPO intelligence platform
          </div>

          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-2.5px] sm:text-7xl">
            See the opportunity.
            <br />
            <span className="font-serif font-normal italic text-[#28734d]">
              Understand the risk.
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-[#686b62]">
            Research IPOs across India and global markets. Understand the
            numbers, track the activity and make more informed decisions.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <a
              href="/calendar"
              className="bg-[#28734d] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#1d593a]"
            >
              Explore IPO market ↗
            </a>
            <a
              href="#about"
              className="border border-[#c9c9bd] px-7 py-4 text-sm font-semibold transition hover:border-[#28734d]"
            >
              How it works
            </a>
          </div>

          <div className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-[#deded4] pt-6 text-xs font-medium uppercase tracking-[1.5px] text-[#77796f]">
            <span>India + Global markets</span>
            <span>Research first</span>
            <span>Built for every investor</span>
          </div>
        </div>

        <aside className="self-center border border-[#deded4] bg-[#f0efe8] p-7">
          <div className="flex items-center justify-between border-b border-[#d8d8cc] pb-5">
            <span className="text-xs font-bold uppercase tracking-[2px]">
              Market intelligence
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a16b36]">
              Preview
            </span>
          </div>

          <div className="py-8">
            <p className="text-sm text-[#77796f]">Your IPO research desk</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              One market.
              <br />
              Better perspective.
            </h2>
            <p className="mt-4 text-sm leading-6 text-[#686b62]">
              Compare companies, understand valuations and follow IPO activity
              without confusing facts with market speculation.
            </p>
          </div>

          <div className="grid grid-cols-2 border-t border-[#d8d8cc] pt-5">
            <div>
              <p className="text-xs text-[#77796f]">Market coverage</p>
              <p className="mt-2 text-lg font-semibold">India + Global</p>
            </div>
            <div>
              <p className="text-xs text-[#77796f]">Platform status</p>
              <p className="mt-2 text-lg font-semibold text-[#28734d]">
                Building
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section
        id="ipo-market"
        className="border-y border-[#deded4] bg-[#eeede6]"
      >
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                Market watch
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                IPO activity
              </h2>
              <p className="mt-3 text-sm text-[#77796f]">
                A research workspace for upcoming and recently listed IPOs.
              </p>
            </div>

            <div className="flex gap-2">
              {['Upcoming', 'Ongoing', 'Listed'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`border px-4 py-2 text-xs font-semibold transition ${
                    activeTab === tab
                      ? 'border-[#28734d] bg-[#28734d] text-white'
                      : 'border-[#d0d0c5] text-[#686b62] hover:border-[#28734d]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-9 border-y border-[#d4d4c9]">
            <div className="grid grid-cols-3 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.5px] text-[#77796f] sm:grid-cols-4">
              <span>Company</span>
              <span>Market</span>
              <span className="hidden sm:block">Issue details</span>
              <span>Status</span>
            </div>
            <div className="border-t border-[#d4d4c9] py-12 text-center">
              <p className="text-lg font-semibold">
                Your IPO feed starts here.
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#77796f]">
                IPO data will appear here once verified data sources are
                connected. No invented listings or market figures.
              </p>
              <span className="mt-5 inline-block border border-[#d4d4c9] px-4 py-2 text-[10px] font-bold uppercase tracking-[1.5px] text-[#77796f]">
                {activeTab} · Awaiting data connection
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-6 py-20">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
          Beyond the headlines
        </p>
        <h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-1.5px]">
          Don&apos;t just follow an IPO. Understand the business behind it.
        </h2>

        <div className="mt-12 grid gap-8 border-t border-[#deded4] pt-8 sm:grid-cols-3">
          {[
            [
              '01',
              'Discover',
              'Find IPO opportunities across Indian and global markets.',
            ],
            [
              '02',
              'Analyse',
              'Study company fundamentals, valuations and risks.',
            ],
            [
              '03',
              'Track',
              'Follow subscriptions, GMP indicators and allotment updates.',
            ],
          ].map(([number, title, description]) => (
            <div key={number}>
              <p className="text-xs font-bold text-[#28734d]">{number}</p>
              <h3 className="mt-4 text-xl font-semibold">{title}</h3>
              <p className="mt-3 max-w-xs text-sm leading-6 text-[#77796f]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#deded4]">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-6 py-7 text-xs text-[#77796f]">
          <span className="font-bold tracking-wide text-[#20251f]">
            IPO<span className="text-[#28734d]">RADAR</span>
          </span>
          <span>Research. Understand. Track.</span>
          <span>Market information is not investment advice.</span>
        </div>
      </footer>
    </main>
  );
}
