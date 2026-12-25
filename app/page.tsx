
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function currentYearStart() {
  return `${indiaToday().slice(0, 4)}-01-01`;
}

type HomeIPO = { id: string; company_name: string; slug: string | null; symbol: string | null; status: string | null; open_date: string | null; close_date: string | null; price_band: string | null; issue_size: number | null; data_status: string | null };

export default function Home() {
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [ipos, setIpos] = useState<HomeIPO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadIPOs() {
      setLoading(true);
      setFeedError('');
      let query = supabase
        .from('ipos')
        .select('id, company_name, slug, symbol, status, open_date, close_date, price_band, issue_size, data_status', { count: 'exact' })
        .eq('market', 'India')
        .eq('is_duplicate', false)
        .order('open_date', { ascending: false, nullsFirst: false })
        .limit(4);

      const today = indiaToday();
      if (activeTab === 'Upcoming') query = query.gte('open_date', today).in('status', ['upcoming', 'unknown']);
      else if (activeTab === 'Ongoing') query = query.in('status', ['open', 'ongoing']);
      else query = query.eq('status', 'listed').gte('listing_date', currentYearStart());

      const { data, error, count } = await query;
      if (!cancelled) {
        if (error) {
          setFeedError('IPO records could not be loaded right now.');
          setIpos([]);
          setTotal(0);
        } else {
          setIpos((data || []) as HomeIPO[]);
          setTotal(count || 0);
        }
        setLoading(false);
      }
    }
    loadIPOs();
    return () => { cancelled = true; };
  }, [activeTab]);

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
            Research Indian IPOs. Understand the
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
            <span>Indian IPO market</span>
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
              <p className="mt-2 text-lg font-semibold">India</p>
            </div>
            <div>
              <p className="text-xs text-[#77796f]">Platform status</p>
              <p className="mt-2 text-lg font-semibold text-[#28734d]">
                Live · expanding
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
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Market watch</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">IPO activity</h2>
              <p className="mt-3 text-sm text-[#77796f]">Upcoming, active and current-year listings. Source data may require verification.</p>
            </div>
            <div className="flex gap-2">
              {['Upcoming', 'Ongoing', 'Listed'].map((tab) => (
                <button key={tab} type="button" aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)} className={`border px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab ? 'border-[#28734d] bg-[#28734d] text-white' : 'border-[#d0d0c5] text-[#686b62] hover:border-[#28734d]'
                }`}>{tab}</button>
              ))}
            </div>
          </div>
          <div className="mt-9 border-y border-[#d4d4c9]">
            <div className="grid grid-cols-3 gap-4 py-4 text-[10px] font-bold uppercase tracking-[1.5px] text-[#77796f] sm:grid-cols-4">
              <span>Company</span><span>Issue dates</span><span className="hidden sm:block">Price band</span><span>Status</span>
            </div>
            {loading ? (
              <div className="border-t border-[#d4d4c9] py-12 text-center text-sm text-[#77796f]">Loading IPO records…</div>
            ) : feedError ? (
              <div className="border-t border-[#d4d4c9] py-12 text-center text-sm text-[#9b3d32]">{feedError}</div>
            ) : ipos.length ? (
              ipos.map((ipo) => (
                <a key={ipo.id} href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`} className="grid grid-cols-3 gap-4 border-t border-[#d4d4c9] py-5 transition hover:bg-[#e8e7df] focus-visible:bg-[#e8e7df] sm:grid-cols-4">
                  <div><p className="text-sm font-semibold">{ipo.company_name}</p>{ipo.symbol && <p className="mt-1 text-xs text-[#77796f]">{ipo.symbol}</p>}</div>
                  <span className="text-xs text-[#686b62]">{ipo.open_date || '—'} – {ipo.close_date || '—'}</span>
                  <span className="hidden text-sm text-[#686b62] sm:block">{ipo.price_band || '—'}</span>
                  <span className="text-xs font-medium">{activeTab}{ipo.data_status === 'unverified' && <span className="mt-1 block text-[9px] uppercase tracking-wide text-[#a16b36]">Unverified source</span>}</span>
                </a>
              ))
            ) : (
              <div className="border-t border-[#d4d4c9] py-12 text-center">
                <p className="text-lg font-semibold">No {activeTab.toLowerCase()} IPO records found.</p>
                <p className="mt-2 text-sm text-[#77796f]">There are no records in this view right now. Check the full calendar for the wider IPO pipeline.</p><a href="/calendar" className="mt-4 inline-flex items-center border border-[#28734d] px-4 py-2 text-xs font-semibold text-[#28734d] transition hover:bg-[#28734d] hover:text-white">Open IPO Calendar →</a>
              </div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#77796f]">{loading ? 'Loading…' : `${total.toLocaleString('en-IN')} ${activeTab.toLowerCase()} records in the current scope`}</p>
            <a href="/calendar" className="text-xs font-semibold text-[#28734d] hover:underline">View current IPO calendar ↗</a>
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
              'Find IPO opportunities in the Indian primary market.',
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


    </main>
  );
}
