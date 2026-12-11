
'use client';

import { useState } from 'react';

const sections = [
  {
    name: 'IPO Listings',
    description: 'Add, edit and manage IPO information.',
    count: 'IPO database',
  },
  {
    name: 'GMP Updates',
    description: 'Manage unofficial grey market premium entries.',
    count: 'GMP records',
  },
  {
    name: 'Subscription Data',
    description: 'Update QIB, NII and retail subscription figures.',
    count: 'Demand data',
  },
  {
    name: 'Market News',
    description: 'Manage news articles and research updates.',
    count: 'Editorial desk',
  },
  {
    name: 'Data Sources',
    description: 'Track source URLs, verification and update timestamps.',
    count: 'Source management',
  },
  {
    name: 'User Management',
    description: 'Review registered accounts and administrator access.',
    count: 'Access control',
  },
];

const tabs = ['Overview', 'Content', 'Data Sources', 'Users'];

export default function AdminPage() {
  const [active, setActive] = useState('Overview');

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-5 border-b border-[#deded4] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              Administration
            </p>
            <h1 className="text-4xl font-black md:text-5xl">
              Control Centre
            </h1>
            <p className="mt-3 text-[#686b62]">
              Manage IPO listings, market data and platform content.
            </p>
          </div>

          <span className="border border-[#deded4] bg-white px-4 py-2 text-xs font-bold text-[#686b62]">
            ADMIN INTERFACE PREVIEW
          </span>
        </div>

        <div className="mb-8 flex flex-wrap gap-2" aria-label="Admin sections">
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={active === item}
              onClick={() => setActive(item)}
              className={`border px-5 py-3 text-sm font-semibold transition ${
                active === item
                  ? 'border-[#28734d] bg-[#28734d] text-white'
                  : 'border-[#deded4] bg-white text-[#686b62] hover:border-[#28734d]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {active === 'Overview' && (
          <>
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['IPO Records', '—'],
                ['GMP Updates', '—'],
                ['News Articles', '—'],
                ['Registered Users', '—'],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="border border-[#deded4] bg-white p-6"
                >
                  <p className="text-sm text-[#686b62]">{label}</p>
                  <p className="mt-3 text-3xl font-black">{value}</p>
                  <p className="mt-2 text-xs text-[#999a91]">
                    Awaiting database connection
                  </p>
                </div>
              ))}
            </div>

            <h2 className="mb-5 text-2xl font-bold">Management modules</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {sections.map((item) => (
                <div
                  key={item.name}
                  className="border border-[#deded4] bg-white p-6"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">
                    {item.count}
                  </p>
                  <h3 className="mt-3 text-xl font-bold">{item.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#686b62]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {active === 'Content' && (
          <div className="grid gap-4 md:grid-cols-2">
            {sections.slice(0, 4).map((item) => (
              <div
                key={item.name}
                className="border border-[#deded4] bg-white p-6"
              >
                <h3 className="font-bold">{item.name}</h3>
                <p className="mt-2 text-sm text-[#686b62]">
                  {item.description}
                </p>
                <p className="mt-5 text-xs text-[#999a91]">
                  Editing tools will be connected during backend integration.
                </p>
              </div>
            ))}
          </div>
        )}

        {active === 'Data Sources' && (
          <div className="border border-[#deded4] bg-white p-7">
            <h2 className="text-xl font-bold">Source verification</h2>
            <p className="mt-3 text-sm leading-7 text-[#686b62]">
              Each data entry will need a source reference, verification status
              and last-updated timestamp. Unofficial GMP information must be
              clearly labelled.
            </p>
            <p className="mt-5 text-xs text-[#999a91]">
              No live data sources are connected yet.
            </p>
          </div>
        )}

        {active === 'Users' && (
          <div className="border border-[#deded4] bg-white p-7">
            <h2 className="text-xl font-bold">User administration</h2>
            <p className="mt-3 text-sm leading-7 text-[#686b62]">
              User accounts, roles and permissions will be managed through the
              authentication database. Administrator access must be verified
              securely on the server.
            </p>
            <p className="mt-5 text-xs text-[#999a91]">
              User management is not active yet.
            </p>
          </div>
        )}

        <div className="mt-8 border-l-2 border-[#28734d] bg-[#eeeee7] p-5">
          <p className="text-sm font-bold">Security notice</p>
          <p className="mt-2 text-sm leading-6 text-[#686b62]">
            This is currently a visual admin interface, not a secured admin
            system. Server-side authentication and role protection must be
            implemented before using it to manage real data.
          </p>
        </div>
      </div>
    </main>
  );
}
