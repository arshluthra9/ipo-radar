
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  market: string | null;
  exchange: string | null;
  ipo_type: string | null;
  status: string | null;
  source_stage: string | null;
  price_band: string | null;
  issue_size: number | null;
  lot_size: number | null;
  open_date: string | null;
  close_date: string | null;
  allotment_date: string | null;
  listing_date: string | null;
  description: string | null;
  data_status: string | null;
  source_name: string | null;
  source_url: string | null;
  issue_price: number | null;
  listing_gain_percent: number | null;
  sector: string | null;
  is_duplicate: boolean;
  duplicate_of: string | null;
};

type DataRow = Record<string, unknown>;

const sections = [
  'Company Overview',
  'Issue Details',
  'Financial Performance',
  'Subscription',
  'GMP History',
  'Important Dates',
];

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return 'Not available';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

function formatDate(value: string | null) {
  if (!value) return 'Not announced';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatLabel(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusLabel(ipo: Pick<IPO, 'status' | 'source_stage'>) {
  const stageLabels: Record<string, string> = {
    drhp_filed: 'DRHP filed',
    announced: 'Announced',
    sebi_observations: 'SEBI observations',
    rhp_filed: 'RHP filed',
  };
  if (ipo.status === 'unknown' && ipo.source_stage) {
    return stageLabels[ipo.source_stage] || formatLabel(ipo.source_stage);
  }
  return ipo.status ? formatLabel(ipo.status) : 'Status unavailable';
}

export default function IPOPage() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

  const [ipo, setIpo] = useState<IPO | null>(null);
  const [financials, setFinancials] = useState<DataRow[]>([]);
  const [subscriptions, setSubscriptions] = useState<DataRow[]>([]);
  const [gmpRecords, setGmpRecords] = useState<DataRow[]>([]);
  const [activeSection, setActiveSection] = useState('Company Overview');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [company, setCompany] = useState('');
  const [searchResults, setSearchResults] = useState<IPO[]>([]);
  const [searching, setSearching] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    if (!slug) return;

    async function loadIPO() {
      setLoading(true);
      setError('');

      let ipoData: IPO | null = null;

      const { data: slugData, error: slugError } = await supabase
        .from('ipos')
        .select('*')
        .eq('slug', slug)
        .eq('market', 'India')
        .maybeSingle();

      if (slugError) {
        setError(slugError.message);
        setLoading(false);
        return;
      }

      ipoData = slugData as IPO | null;

      // Resolve legacy duplicate slugs to the retained canonical IPO record.
      if (ipoData?.duplicate_of) {
        const { data: canonicalData, error: canonicalError } = await supabase
          .from('ipos')
          .select('*')
          .eq('id', ipoData.duplicate_of)
          .eq('market', 'India')
          .maybeSingle();
        if (canonicalError) {
          setError(canonicalError.message);
          setLoading(false);
          return;
        }
        if (canonicalData) ipoData = canonicalData as IPO;
      }

      // Also support detail URLs using the IPO UUID.
      if (
        !ipoData &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          String(slug)
        )
      ) {
        const { data, error: idError } = await supabase
          .from('ipos')
          .select('*')
          .eq('id', slug)
          .eq('market', 'India')
          .maybeSingle();

        if (idError) {
          setError(idError.message);
          setLoading(false);
          return;
        }

        ipoData = data as IPO | null;
        if (ipoData?.duplicate_of) {
          const { data: canonicalData, error: canonicalError } = await supabase
            .from('ipos')
            .select('*')
            .eq('id', ipoData.duplicate_of)
            .maybeSingle();
          if (canonicalError) {
            setError(canonicalError.message);
            setLoading(false);
            return;
          }
          if (canonicalData) ipoData = canonicalData as IPO;
        }
      }

      if (!ipoData) {
        setError('This IPO could not be found in the database.');
        setLoading(false);
        return;
      }

      setIpo(ipoData);

      const [financialResult, subscriptionResult, gmpResult] =
        await Promise.all([
          supabase
            .from('ipo_financials')
            .select('*')
            .eq('ipo_id', ipoData.id),

          supabase
            .from('ipo_subscriptions')
            .select('*')
            .eq('ipo_id', ipoData.id)
            .order('recorded_at', { ascending: false }),

          supabase
            .from('ipo_gmp')
            .select('*')
            .eq('ipo_id', ipoData.id)
            .order('recorded_at', { ascending: false }),
        ]);

      setFinancials((financialResult.data || []) as DataRow[]);
      setSubscriptions((subscriptionResult.data || []) as DataRow[]);
      setGmpRecords((gmpResult.data || []) as DataRow[]);

      setLoading(false);
    }

    loadIPO();
  }, [slug]);

  async function copyProfileLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyMessage('Profile link copied.');
    } catch {
      setCopyMessage('Could not copy the link in this browser.');
    }
  }

  async function handleSearch() {
    const term = company.trim();

    if (!term) return;

    setSearching(true);

    const { data, error: searchError } = await supabase
      .from('ipos')
      .select(
        'id, company_name, slug, symbol, market, exchange, ipo_type, status, source_stage, price_band, issue_size, lot_size, open_date, close_date, allotment_date, listing_date, description'
      )
      .eq('market', 'India')
      .eq('is_duplicate', false)
      .or(`company_name.ilike.%${term.replace(/[,%()]/g, ' ')}%,symbol.ilike.%${term.replace(/[,%()]/g, ' ')}%`)
      .limit(10);

    if (searchError) {
      setSearchResults([]);
    } else {
      setSearchResults((data || []) as IPO[]);
    }

    setSearching(false);
  }

  const issueDetails = ipo
    ? [
        ['Market', ipo.market],
        ['Exchange', ipo.exchange],
        ['IPO type', ipo.ipo_type],
        ['Sector', ipo.sector],
        ['Price band', ipo.price_band],
        ['Issue price', ipo.issue_price != null ? `₹${Number(ipo.issue_price).toLocaleString('en-IN')}` : null],
        ['Listing-day gain', ipo.listing_gain_percent != null ? `${Number(ipo.listing_gain_percent) > 0 ? '+' : ''}${Number(ipo.listing_gain_percent).toFixed(2)}%` : null],
        [
          'Issue size',
          ipo.issue_size !== null
            ? `₹${Number(ipo.issue_size).toLocaleString('en-IN')} crore`
            : null,
        ],
        ['Lot size', ipo.lot_size],
      ]
    : [];

  const dates = ipo
    ? [
        ['Opening date', ipo.open_date],
        ['Closing date', ipo.close_date],
        ['Allotment date', ipo.allotment_date],
        ['Listing date', ipo.listing_date],
      ]
    : [];

  return (
    <main className="min-h-screen radar-interior radar-detail bg-[#f5f5ef] px-6 py-12 text-[#17271f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            IPO research centre
          </p>

          <h1 className="break-words text-4xl font-black md:text-5xl">
            {loading ? 'Loading IPO...' : ipo?.company_name || 'IPO Details'}
          </h1>

          <p className="mt-3 max-w-2xl text-[#686b62]">
            Examine the company&apos;s business, financials, issue structure and
            available market data before evaluating an IPO.
          </p>

          {ipo && (
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
              {ipo.symbol && (
                <span className="border border-[#deded4] px-3 py-2">
                  {ipo.symbol}
                </span>
              )}
              <span className="border border-[#deded4] px-3 py-2">
                {ipo.market || 'Market not specified'}
              </span>
              <span className="bg-[#e8eee7] px-3 py-2 font-semibold capitalize text-[#28734d]">
                {getStatusLabel(ipo)}
              </span>
              <button type="button" onClick={() => void copyProfileLink()} className="border border-[#deded4] px-3 py-2 font-semibold text-[#28734d] hover:border-[#28734d]">
                Copy profile link
              </button>
              {copyMessage && <span role="status" className="text-xs text-[#77796f]">{copyMessage}</span>}
            </div>
          )}
        </div>

        {ipo && ipo.data_status !== 'verified' && (
          <div className="mb-8 border border-[#d8c9a9] bg-[#fbf7ed] p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">IPO master data is unverified</p>
            <p className="mt-2 text-sm leading-6 text-[#6d6048]">
              Treat issue details and dates as provisional until checked against official exchange or company filings.
              {ipo.source_name ? ` Source: ${ipo.source_name}.` : ''}
            </p>
            {ipo.source_url && <a href={ipo.source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#785b24] underline">Open recorded source</a>}
          </div>
        )}

        <section className="mb-8 border border-[#deded4] bg-white p-6">
          <label htmlFor="ipo-search" className="mb-3 block text-sm font-bold">
            Search other IPOs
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
              placeholder="Enter company name or symbol..."
              className="min-w-0 flex-1 border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
            />

            <button
              type="button"
              onClick={handleSearch}
              disabled={!company.trim() || searching}
              className="bg-[#28734d] px-7 py-3 font-bold text-white hover:bg-[#205d3e] disabled:opacity-50"
            >
              {searching ? 'Searching...' : 'Explore IPO'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="mt-4 divide-y divide-[#deded4] border-y border-[#deded4]">
              {searchResults.map((result) => (
                <Link
                  key={result.id}
                  href={`/ipo/${encodeURIComponent(result.slug || result.id)}`}
                  className="block py-4 hover:text-[#28734d]"
                >
                  <span className="font-semibold">{result.company_name}</span>
                  <span className="ml-3 text-xs text-[#77796f]">
                    {result.market || 'Market not specified'}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {company.trim() && searchResults.length === 0 && !searching && (
            <p className="mt-4 text-sm text-[#77796f]">
              No matching companies found. Click Explore IPO to search.
            </p>
          )}
        </section>

        {loading ? (
          <div className="border border-[#deded4] bg-white p-12 text-center text-[#77796f]">
            Loading company information from Supabase...
          </div>
        ) : error ? (
          <div className="border border-[#deded4] bg-white p-10">
            <h2 className="text-xl font-bold">Unable to load this IPO</h2>
            <p className="mt-3 text-sm text-red-700">{error}</p>
            <Link
              href="/explorer"
              className="mt-6 inline-block font-semibold text-[#28734d] hover:underline"
            >
              ← Back to IPO Explorer
            </Link>
          </div>
        ) : ipo ? (
          <>
            <section className="mb-8 border border-[#deded4] bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                Research workspace
              </p>

              <h2 className="mt-2 break-words text-2xl font-bold">
                {ipo.company_name}
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#686b62]">
                {ipo.description ||
                  'A company description has not yet been added to the database.'}
              </p>
            </section>

            <section aria-label="IPO key details" className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Price band', value: ipo.price_band || 'Not announced' },
                { label: 'Issue size', value: ipo.issue_size != null ? `₹${Number(ipo.issue_size).toLocaleString('en-IN')} crore` : 'Not available' },
                { label: 'Lot size', value: ipo.lot_size != null ? `${ipo.lot_size} shares` : 'Not announced' },
                { label: 'Listing date', value: formatDate(ipo.listing_date) },
              ].map((item) => (
                <div key={item.label} className="border border-[#deded4] bg-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#77796f]">{item.label}</p>
                  <p className="mt-2 break-words text-lg font-semibold tabular-nums text-[#20251f]">{item.value}</p>
                </div>
              ))}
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

                <h2 className="mt-3 text-3xl font-bold">
                  {activeSection}
                </h2>

                {activeSection === 'Company Overview' && (
                  <div className="mt-6 space-y-4 text-sm leading-7 text-[#686b62]">
                    <p>
                      <strong>Company:</strong> {ipo.company_name}
                    </p>
                    <p>
                      <strong>Market:</strong> {ipo.market || 'Not available'}
                    </p>
                    <p>
                      <strong>Exchange:</strong> {ipo.exchange || 'Not available'}
                    </p>
                    <p>
                      {ipo.description ||
                        'No verified company description has been added yet.'}
                    </p>
                  </div>
                )}

                {activeSection === 'Issue Details' && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {issueDetails.map(([label, value]) => (
                      <div
                        key={label}
                        className="border-b border-[#eeeDE5] py-3"
                      >
                        <p className="text-xs text-[#77796f]">{label}</p>
                        <p className="mt-1 font-semibold">
                          {formatValue(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {activeSection === 'Financial Performance' && (
                  <div className="mt-6">
                    {financials.length === 0 ? (
                      <p className="text-sm leading-7 text-[#77796f]">
                        No financial records are currently available for this IPO.
                        Financial figures will appear here when verified records
                        are added to the database.
                      </p>
                    ) : (
                      <div className="space-y-5">
                        {financials.map((record, index) => (
                          <div
                            key={String(record.id || index)}
                            className="border border-[#deded4] p-4"
                          >
                            {record.data_status !== 'verified' && (
                              <div className="mb-4 border border-[#d8c9a9] bg-[#fbf7ed] p-3">
                                <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">Unverified financial data</p>
                                <p className="mt-1 text-xs leading-5 text-[#6d6048]">Transcribed from the linked offer document. These figures have not been independently verified and should be treated as provisional research data.</p>
                              </div>
                            )}
                            <div className="grid gap-4 sm:grid-cols-2">
                              {Object.entries(record)
                                .filter(
                                  ([key]) =>
                                    key !== 'id' && key !== 'ipo_id'
                                )
                                .map(([key, value]) => (
                                  <div
                                    key={key}
                                    className="border-b border-[#eeeDE5] py-2"
                                  >
                                    <p className="text-xs text-[#77796f]">
                                      {formatLabel(key)}
                                    </p>
                                    {key === 'source_url' && typeof value === 'string' && value.startsWith('http') ? (
                                      <a href={value} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block break-all text-sm font-semibold text-[#28734d] underline">
                                        Open source document
                                      </a>
                                    ) : (
                                      <p className="mt-1 break-words text-sm font-semibold">
                                        {formatValue(value)}
                                      </p>
                                    )}
                                  </div>
                                ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeSection === 'Subscription' && (
                  <div className="mt-6">
                    {subscriptions.some((record) => record.data_status !== 'verified') && (
                      <div className="mb-5 border border-[#d8c9a9] bg-[#fbf7ed] p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">Subscription data is unverified</p>
                        <p className="mt-1 text-xs leading-5 text-[#6d6048]">These historical snapshots come from a secondary data source. Check the exchange for official figures. The recorded source timestamp and basis are shown where available.</p>
                      </div>
                    )}
                    {subscriptions.length === 0 ? (
                      <p className="text-sm leading-7 text-[#77796f]">
                        No subscription records are available for this IPO yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#deded4] text-xs uppercase text-[#77796f]">
                              <th className="py-3 pr-4">Category</th>
                              <th className="py-3 pr-4">Subscription</th>
                              <th className="py-3 pr-4">Source as of</th>
                              <th className="py-3">Data status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subscriptions.map((record, index) => (
                              <tr
                                key={String(record.id || index)}
                                className="border-b border-[#eeeDE5]"
                              >
                                <td className="py-4 pr-4 font-semibold">
                                  {formatValue(record.category)}
                                </td>
                                <td className="py-4 pr-4">
                                  {record.subscription_times == null
                                    ? 'Not available'
                                    : `${record.subscription_times}x`}
                                </td>
                                <td className="py-4 pr-4">
                                  {formatDate((record.source_as_of || record.recorded_at) as string | null)}
                                  {record.basis != null && String(record.basis).length > 0 ? <span className="mt-1 block text-xs text-[#77796f]">{formatLabel(String(record.basis))}</span> : null}
                                </td>
                                <td className="py-4 text-xs font-semibold">
                                  {formatLabel(String(record.data_status || 'unknown'))}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeSection === 'GMP History' && (
                  <div className="mt-6">
                    <div className="mb-5 border border-[#d8c9a9] bg-[#fbf7ed] p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#785b24]">Unofficial market indication</p>
                      <p className="mt-1 text-xs leading-5 text-[#6d6048]">GMP is an unofficial grey-market quote, not an exchange price or reliable listing prediction. Treat every value as speculative and check its source and timestamp.</p>
                    </div>
                    {gmpRecords.length === 0 ? (
                      <p className="text-sm leading-7 text-[#77796f]">
                        No GMP history is available for this IPO yet.
                        Figures will appear when records are added by the admin.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#deded4] text-xs uppercase text-[#77796f]">
                              <th className="py-3 pr-4">GMP / share</th>
                              <th className="py-3 pr-4">Indicative price</th>
                              <th className="py-3 pr-4">Source / status</th>
                              <th className="py-3">Recorded</th>
                            </tr>
                          </thead>
                          <tbody>
                            {gmpRecords.map((record, index) => (
                              <tr
                                key={String(record.id || index)}
                                className="border-b border-[#eeeDE5]"
                              >
                                <td className="py-4 pr-4 font-semibold">
                                  {record.gmp_value == null
                                    ? 'Not available'
                                    : `₹${record.gmp_value}`}
                                </td>
                                <td className="py-4 pr-4">
                                  {record.gmp_value != null && ipo.issue_price != null && Number(ipo.issue_price) > 0 ? (
                                    <div>
                                      <p className="font-semibold">₹{(Number(ipo.issue_price) + Number(record.gmp_value)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                                      <p className="mt-1 text-xs text-[#77796f]">{((Number(record.gmp_value) / Number(ipo.issue_price)) * 100).toFixed(2)}% vs issue price</p>
                                    </div>
                                  ) : 'Not calculable'}
                                </td>
                                <td className="py-4 pr-4">
                                  {typeof record.source_url === 'string' && record.source_url.startsWith('http') ? (
                                    <a href={record.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#28734d] underline">{formatValue(record.source)}</a>
                                  ) : formatValue(record.source)}
                                  <span className="mt-1 block text-xs text-[#77796f]">{formatLabel(String(record.data_status || 'unverified'))}</span>
                                </td>
                                <td className="py-4">
                                  {formatDate(
                                    record.recorded_at as string | null
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeSection === 'Important Dates' && (
                  <div className="mt-6 space-y-4 text-sm">
                    {dates.map(([label, value]) => (
                      <div
                        key={label}
                        className="flex flex-col justify-between gap-1 border-b border-[#eeeDE5] pb-3 sm:flex-row"
                      >
                        <span className="text-[#686b62]">{label}</span>
                        <span className="font-semibold">
                          {formatDate(value as string | null)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-8 border-t border-[#deded4] pt-5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#999a91]">
                    Data displayed from the IPO RADAR database
                  </span>
                </div>
              </section>
            </div>
          </>
        ) : null}

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          IPO information may be incomplete or delayed. GMP and subscription
          figures are not guaranteed live data. Verify important information
          with official exchange, company and registrar sources. This page is
          for research and educational purposes, not investment advice.
        </p>
      </div>
    </main>
  );
}
