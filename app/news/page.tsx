
'use client';

import { useState } from 'react';

const categories = [
  'All News',
  'India IPOs',
  'Global IPOs',
  'Market Updates',
  'Analysis',
];

const newsSections = [
  {
    category: 'India IPOs',
    title: 'Upcoming Indian IPOs',
    description:
      'Follow companies preparing to enter the Indian primary market.',
  },
  {
    category: 'Global IPOs',
    title: 'Global IPO Watch',
    description: 'Explore IPO developments across international markets.',
  },
  {
    category: 'Market Updates',
    title: 'Subscription & Listing Updates',
    description:
      'Keep track of important subscription and listing developments.',
  },
  {
    category: 'Analysis',
    title: 'IPO Research & Insights',
    description:
      'Understand valuation, business models, risks and market sentiment.',
  },
];

export default function NewsPage() {
  const [activeCategory, setActiveCategory] = useState('All News');
  const [search, setSearch] = useState('');

  const filteredSections = newsSections.filter((item) => {
    const matchesCategory =
      activeCategory === 'All News' || item.category === activeCategory;

    const query = search.trim().toLowerCase();

    const matchesSearch =
      item.title.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  function resetFilters() {
    setActiveCategory('All News');
    setSearch('');
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Market intelligence
          </p>

          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            IPO News & Insights
          </h1>

          <p className="mt-3 max-w-2xl text-[#686b62]">
            Follow primary market developments, company announcements, listing
            updates and research across India and global markets.
          </p>
        </div>

        <section className="mb-10 border border-[#deded4] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
            News desk
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            Understand what moves the IPO market.
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#686b62]">
            IPO RADAR will bring together verified market developments and
            useful research so investors can look beyond headlines.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <span className="border border-[#deded4] px-3 py-2 text-xs font-semibold">
              INDIA
            </span>
            <span className="border border-[#deded4] px-3 py-2 text-xs font-semibold">
              GLOBAL
            </span>
            <span className="border border-[#deded4] px-3 py-2 text-xs font-semibold">
              RESEARCH
            </span>
          </div>
        </section>

        <div className="mb-6 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Explore coverage
            </p>
            <h2 className="mt-2 text-2xl font-bold">Latest coverage</h2>
          </div>

          <div className="relative w-full md:max-w-xs">
            <label htmlFor="news-search" className="sr-only">
              Search news topics
            </label>

            <input
              id="news-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search news topics..."
              className="w-full border border-[#deded4] bg-white px-4 py-3 pr-16 text-sm outline-none focus:border-[#28734d]"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#28734d] hover:underline"
                aria-label="Clear search"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="mb-8 flex flex-wrap gap-2" aria-label="News categories">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
              className={`border px-4 py-2 text-sm font-semibold transition ${
                activeCategory === category
                  ? 'border-[#28734d] bg-[#28734d] text-white'
                  : 'border-[#deded4] bg-white text-[#686b62] hover:border-[#28734d] hover:text-[#28734d]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <p className="mb-4 text-xs text-[#77796f]" aria-live="polite">
          Showing {filteredSections.length} of {newsSections.length} coverage
          categories
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredSections.map((item) => (
            <article
              key={item.category}
              className="border border-[#deded4] bg-white p-7 transition hover:border-[#28734d]"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  {item.category}
                </span>
                <span aria-hidden="true" className="text-xl text-[#28734d]">
                  ↗
                </span>
              </div>

              <h3 className="text-2xl font-bold">{item.title}</h3>

              <p className="mt-3 text-sm leading-7 text-[#686b62]">
                {item.description}
              </p>

              <div className="mt-7 border-t border-[#eeeDE5] pt-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#999a91]">
                  News feed coming soon
                </span>
              </div>
            </article>
          ))}
        </div>

        {filteredSections.length === 0 && (
          <div className="border border-dashed border-[#c9c9bd] bg-white p-12 text-center">
            <p className="font-bold">No matching topics found.</p>

            <p className="mt-2 text-sm text-[#686b62]">
              Try another search or category.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 bg-[#28734d] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#205d3e]"
            >
              Reset filters
            </button>
          </div>
        )}

        <section className="mt-12 border-t border-[#deded4] pt-8">
          <h2 className="text-xl font-bold">Our editorial standard</h2>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#686b62]">
            News and market information will be attributed to identifiable
            sources. Rumours, unofficial GMP figures and confirmed exchange
            announcements will be clearly distinguished. No fabricated
            headlines or market figures.
          </p>
        </section>

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          News feeds and verified source integrations have not been connected
          yet. This page currently displays the planned coverage categories,
          not live news.
        </p>
      </div>
    </main>
  );
}
