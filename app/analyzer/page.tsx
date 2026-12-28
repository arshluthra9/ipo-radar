
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function AnalyzerPage() {
  const [company, setCompany] = useState('');
  const [issuePrice, setIssuePrice] = useState('');
  const [faceValue, setFaceValue] = useState('');
  const [lotSize, setLotSize] = useState('');
  const [gmp, setGmp] = useState('');
  const [lookup, setLookup] = useState('');
  const [matches, setMatches] = useState<{ id: string; company_name: string; symbol: string | null; status: string | null; issue_price: number | null; lot_size: number | null }[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMessage, setLookupMessage] = useState('');

  async function searchIPORecords() {
    const term = lookup.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!term) return;
    setLookupLoading(true);
    setLookupMessage('');
    try {
      const { data, error } = await supabase
        .from('ipos')
        .select('id, company_name, symbol, status, issue_price, lot_size')
        .eq('market', 'India')
        .eq('is_duplicate', false)
        .or(`company_name.ilike.%${term}%,symbol.ilike.%${term}%`)
        .order('company_name', { ascending: true })
        .limit(8);
      if (error) throw error;
      setMatches(data || []);
      if (!data?.length) setLookupMessage('No matching Indian IPO found. You can still enter the details manually.');
    } catch {
      setMatches([]);
      setLookupMessage('IPO lookup is temporarily unavailable. You can still enter the details manually.');
    } finally {
      setLookupLoading(false);
    }
  }

  async function selectIPORecord(ipo: (typeof matches)[number]) {
    setCompany(ipo.company_name);
    setIssuePrice(ipo.issue_price != null ? String(ipo.issue_price) : '');
    setLotSize(ipo.lot_size != null ? String(ipo.lot_size) : '');
    setFaceValue('');
    setGmp('');
    setMatches([]);
    let message = ipo.issue_price == null || ipo.lot_size == null
      ? 'IPO selected. Some issue details are missing in the database; fill those fields manually.'
      : 'Issue price and lot size filled from the IPO database. Verify them against the offer document.';

    const { data, error } = await supabase
      .from('ipo_gmp')
      .select('gmp_value, source, source_recorded_at, recorded_at, last_seen_at, data_status')
      .eq('ipo_id', ipo.id)
      .not('gmp_value', 'is', null)
      .order('recorded_at', { ascending: false })
      .limit(40);

    if (!error && data?.length) {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      const latestBySource = new Map<string, (typeof data)[number]>();
      for (const quote of data) {
        const sourceKey = (quote.source || '').trim().toLowerCase();
        const seenAt = new Date(quote.source_recorded_at || quote.recorded_at || '').getTime();
        if (!sourceKey || !Number.isFinite(seenAt) || seenAt < cutoff || quote.data_status === 'stale' || quote.data_status === 'disputed') continue;
        if (!latestBySource.has(sourceKey)) latestBySource.set(sourceKey, quote);
      }
      const values = Array.from(latestBySource.values())
        .map((quote) => Number(quote.gmp_value))
        .filter((value) => Number.isFinite(value) && Math.abs(value) <= 10000)
        .sort((a, b) => a - b);
      if (values.length) {
        const middle = Math.floor(values.length / 2);
        const median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
        setGmp(String(median));
        message += ` Recent GMP filled from the median of ${values.length} source quote(s) with a source timestamp or first capture within the last 24 hours. It is unofficial; you can edit it.`;
      } else {
        message += ' No fresh GMP quotes are available; enter a value manually if you have a source.';
      }
    } else {
      message += ' No recent GMP quote was found; enter a value manually if you have a source.';
    }
    setLookupMessage(message);
  }

  const price = Number(issuePrice);
  const face = Number(faceValue);
  const lot = Number(lotSize);
  const premium = Number(gmp);

  const valid =
    company.trim() !== '' &&
    issuePrice !== '' &&
    lotSize !== '' &&
    gmp !== '' &&
    Number.isFinite(price) &&
    Number.isFinite(lot) &&
    Number.isFinite(premium) &&
    (faceValue === '' || (Number.isFinite(face) && face > 0)) &&
    price > 0 &&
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
    <main className="min-h-screen radar-interior radar-analyzer bg-[#f5f5ef] text-[#17271f]">
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
          Research tools / Analyzer
        </p>

        <div className="mt-5 grid gap-12 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-1.8px] sm:text-6xl">
              IPO Analyzer
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#686b62]">
              Build a simple what-if scenario using issue price, lot size and an unofficial GMP indication. Start with an IPO from our directory or enter the details yourself.
            </p>

            <div className="mt-8 rounded-2xl border border-[#deded4] bg-white/70 p-5 sm:p-7">
              <div className="mb-7 border-b border-[#deded4] pb-6">
                <label htmlFor="ipo-lookup" className="text-xs font-bold uppercase tracking-wider text-[#686b62]">
                  Find an IPO in the database
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="ipo-lookup"
                    value={lookup}
                    onChange={(e) => setLookup(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void searchIPORecords(); }}
                    placeholder="Search Indian IPO by company name or symbol"
                    className="min-w-0 flex-1 border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                  />
                  <button type="button" onClick={() => void searchIPORecords()} disabled={!lookup.trim() || lookupLoading} className="bg-[#28734d] px-5 py-3 text-xs font-bold text-white disabled:opacity-50">
                    {lookupLoading ? 'Searching…' : 'Find IPO'}
                  </button>
                </div>
                {lookupMessage && <p className="mt-3 text-xs leading-5 text-[#77796f]">{lookupMessage}</p>}
                {matches.length > 0 && (
                  <div className="mt-3 divide-y divide-[#deded4] border-y border-[#deded4]">
                    {matches.map((ipo) => (
                      <div key={ipo.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-sm font-semibold">{ipo.company_name}</p>
                          <p className="mt-1 text-xs text-[#77796f]">{[ipo.symbol, ipo.status, ipo.issue_price != null ? `Issue price ₹${ipo.issue_price}` : 'Price unavailable', ipo.lot_size != null ? `Lot ${ipo.lot_size}` : 'Lot unavailable'].filter(Boolean).join(' · ')}</p>
                        </div>
                        <button type="button" onClick={() => selectIPORecord(ipo)} className="border border-[#28734d] px-4 py-2 text-xs font-bold text-[#28734d]">Use IPO details</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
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

          <aside className="h-fit overflow-hidden rounded-3xl border border-[#173b2a] bg-[#183d2b] p-6 text-white shadow-xl sm:sticky sm:top-24 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#a9d3b6]">
              Your calculation
            </p>

            <h2 className="mt-3 text-2xl font-semibold">
              {company.trim() || 'IPO overview'}
            </h2>

            <p className="mt-1 text-xs text-white/65">
              India · Illustrative calculation from your inputs
            </p>

            <div className="mt-7 space-y-5 border-y border-white/15 py-6">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-white/65">Estimated listing price</span>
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

            <div className="mt-7 rounded-2xl bg-white/8 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-white/65">
                Estimated gain / loss per lot
              </p>

              <p
                className={`mt-2 text-4xl font-semibold tracking-tight ${
                  estimatedGain < 0 ? 'text-[#f2c48f]' : 'text-[#a9d3b6]'
                }`}
              >
                {valid
                  ? `${estimatedGain > 0 ? '+' : estimatedGain < 0 ? '−' : ''}${formatAmount(Math.abs(estimatedGain))}`
                  : '—'}
              </p>

              <p className="mt-3 text-xs leading-5 text-white/60">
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
