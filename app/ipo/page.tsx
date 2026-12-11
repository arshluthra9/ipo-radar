
'use client';

import { useState } from 'react';

const sections = [
  'Company Overview',
  'Issue Details',
  'Financial Performance',
  'Strengths',
  'Risks',
  'Important Dates',
];

export default function IPOPage() {
  const [activeSection, setActiveSection] = useState('Company Overview');
  const [company, setCompany] = useState('');
  const [searchedCompany, setSearchedCompany] = useState('');

  function handleSearch() {
    setSearchedCompany(company.trim());
    setActiveSection('Company Overview');
  }

  function clearSearch() {
    setCompany('');
    setSearchedCompany('');
    setActiveSection('Company Overview');
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            IPO research centre
          </p>
          <h1 className="text-4xl font-black md:text-5xl">IPO Details</h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Examine a company&apos;s business, financials, issue structure and
            potential risks before evaluating an IPO.
          </p>
        </div>

        <section className="mb-8 border border-[#deded4] bg-white p-6">
          <label
            htmlFor="ipo-search"
            className="mb-3 block text-sm font-bold"
          >
            Search for an IPO
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="ipo-search"
              type="search"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              placeholder="Enter company or IPO name..."
              className="min-w-0 flex-1 border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
            />

            <button
              type="button"
              onClick={handleSearch}
              disabled={!company.trim()}
              className="bg-[#28734d] px-7 py-3 font-bold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Explore IPO
            </button>

            {company && (
              <button
                type="button"
                onClick={clearSearch}
                className="border border-[#deded4] px-5 py-3 text-sm font-semibold text-[#686b62] hover:border-[#28734d]"
              >
                Clear
              </button>
            )}
          </div>

          <p className="mt-3 text-xs text-[#77796f]">
            Search is currently a preview. IPO database search will be
            connected during data integration.
          </p>
        </section>

        <section className="mb-8 border border-[#deded4] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
            Research workspace
          </p>

          <h2 className="mt-2 break-words text-2xl font-bold">
            {searchedCompany || 'Select an IPO to begin'}
          </h2>

          <p className="mt-2 text-sm text-[#686b62]">
            {searchedCompany
              ? 'This company name has been entered into the research workspace. Verified company data will be connected later.'
              : 'A structured view of the information investors should examine.'}
          </p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
          <nav
            className="border border-[#deded4] bg-white p-3"
            aria-label="IPO research sections"
          >
            {sections.map((section) => (
              <button
                key={section}
                type="button"
                aria-pressed={activeSection === section}
                onClick={() => setActiveSection(section)}
                className={`mb-1 w-full px-4 py-3 text-left text-sm font-semibold transition ${
                  activeSection === section
                    ? 'bg-[#28734d] text-white'
                    : 'text-[#686b62] hover:bg-[#f1f1e9]'
                }`}
              >
                {section}
              </button>
            ))}
          </nav>

          <section className="min-h-[320px] border border-[#deded4] bg-white p-7">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Research section
            </p>

            <h2 className="mt-3 text-3xl font-bold">{activeSection}</h2>

            {activeSection === 'Company Overview' && (
              <div className="mt-6 space-y-4 text-sm leading-7 text-[#686b62]">
                <p>
                  Understand what the company does and how it earns revenue.
                </p>
                <p>
                  Review its industry, business model, major products, customers
                  and competitive position.
                </p>
              </div>
            )}

            {activeSection === 'Issue Details' && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  'Issue size',
                  'Price band',
                  'Fresh issue',
                  'Offer for sale',
                  'Lot size',
                  'Listing exchange',
                ].map((item) => (
                  <div key={item} className="border-b border-[#eeeDE5] py-3">
                    <p className="text-xs text-[#77796f]">{item}</p>
                    <p className="mt-1 font-semibold">
                      Awaiting verified data
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'Financial Performance' && (
              <div className="mt-6 space-y-4 text-sm leading-7 text-[#686b62]">
                <p>Review revenue, profit, margins, debt and cash flow.</p>
                <p>
                  Compare financial performance across multiple financial
                  years rather than relying on a single figure.
                </p>
                <p className="font-semibold text-[#77796f]">
                  Financial statements will appear after verified data
                  integration.
                </p>
              </div>
            )}

            {activeSection === 'Strengths' && (
              <div className="mt-6 text-sm leading-7 text-[#686b62]">
                Examine competitive advantages, market opportunity, customer
                relationships and growth potential.
              </div>
            )}

            {activeSection === 'Risks' && (
              <div className="mt-6 text-sm leading-7 text-[#686b62]">
                Examine business concentration, debt, legal proceedings,
                industry uncertainty, valuation and use of IPO proceeds.
              </div>
            )}

            {activeSection === 'Important Dates' && (
              <div className="mt-6 space-y-4 text-sm leading-7 text-[#686b62]">
                {[
                  'IPO opening and closing dates',
                  'Allotment announcement',
                  'Refund and demat credit dates',
                  'Expected listing date',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex flex-col justify-between gap-1 border-b border-[#eeeDE5] pb-3 sm:flex-row"
                  >
                    <span>{item}</span>
                    <span className="font-semibold text-[#77796f]">
                      Awaiting verified data
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 border-t border-[#deded4] pt-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#999a91]">
                Verified IPO data integration coming soon
              </span>
            </div>
          </section>
        </div>

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          This is a research interface, not a live IPO database. Company
          information and figures will only be displayed after verification.
          Nothing on this page should be treated as investment advice.
        </p>
      </div>
    </main>
  );
}
