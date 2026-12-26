'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function currentYearStart() { return `${indiaToday().slice(0, 4)}-01-01`; }
function shortDate(value: string | null) {
  if (!value) return 'Dates to be announced';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
type HomeIPO = { id: string; company_name: string; slug: string | null; symbol: string | null; status: string | null; open_date: string | null; close_date: string | null; listing_date: string | null; price_band: string | null; issue_size: number | null; data_status: string | null };

export default function Home() {
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [ipos, setIpos] = useState<HomeIPO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadIPOs() {
      setLoading(true); setFeedError('');
      let query = supabase.from('ipos')
        .select('id, company_name, slug, symbol, status, open_date, close_date, listing_date, price_band, issue_size, data_status', { count: 'exact' })
        .eq('market', 'India').eq('is_duplicate', false)
        .order(activeTab === 'Listed' ? 'listing_date' : 'open_date', { ascending: activeTab === 'Listed' ? false : true, nullsFirst: false }).limit(5);
      const today = indiaToday();
      if (activeTab === 'Upcoming') query = query.gte('open_date', today).in('status', ['upcoming', 'unknown']);
      else if (activeTab === 'Ongoing') query = query.in('status', ['open', 'ongoing']);
      else query = query.eq('status', 'listed').gte('listing_date', currentYearStart());
      const { data, error, count } = await query;
      if (!cancelled) {
        if (error) { setFeedError('IPO records could not be loaded right now. Please try again shortly.'); setIpos([]); setTotal(0); }
        else { setIpos((data || []) as HomeIPO[]); setTotal(count || 0); }
        setLoading(false);
      }
    }
    loadIPOs();
    return () => { cancelled = true; };
  }, [activeTab]);

  return (
    <main className="radar-home">
      <section className="radar-hero immersive-stage">
        <div className="stage-universe" aria-hidden="true">
          <div className="stage-aurora stage-aurora-a" /><div className="stage-aurora stage-aurora-b" />
          <div className="stage-grid" /><div className="stage-grain" />
          <div className="stage-orbit stage-orbit-a" /><div className="stage-orbit stage-orbit-b" />
          <div className="stage-core" />
          <div className="bull-art" aria-hidden="true">
            <svg viewBox="0 0 620 430" role="presentation">
              <defs>
                <linearGradient id="bull-coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#477d58"/><stop offset=".55" stopColor="#174b35"/><stop offset="1" stopColor="#0d3025"/></linearGradient>
                <linearGradient id="bull-horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffef0"/><stop offset="1" stopColor="#a8c5a7"/></linearGradient>
              </defs>
              <ellipse cx="315" cy="382" rx="230" ry="25" fill="#1c5538" opacity=".12"/>
              <path d="M103 180 C75 157 55 128 61 95 C77 124 96 133 119 136 C126 103 146 80 172 65 C154 102 155 126 174 145 C218 120 284 117 337 138 C378 154 407 173 440 181 L487 165 L518 181 L542 174 L566 195 L552 226 L523 242 L488 238 L467 267 L452 350 L421 350 L419 270 L366 280 L348 355 L317 355 L319 273 L246 267 L225 353 L193 353 L195 258 L151 240 L132 284 L105 274 L121 220 Z" fill="url(#bull-coat)" stroke="#174b35" strokeWidth="5" strokeLinejoin="round"/>
              <path d="M477 171 C481 143 500 125 526 120 C512 140 510 153 521 167 M493 174 C510 147 535 139 559 147 C538 155 526 169 525 189" fill="none" stroke="url(#bull-horn)" strokeWidth="12" strokeLinecap="round"/>
              <path d="M523 202 Q545 193 560 205 Q546 225 522 223" fill="#d7e8d3" stroke="#174b35" strokeWidth="4"/>
              <circle cx="511" cy="190" r="5" fill="#f5f8e9"/>
              <path d="M139 164 Q110 119 84 115 M146 168 Q120 132 108 130" fill="none" stroke="#0d3025" strokeWidth="9" strokeLinecap="round"/>
              <path d="M195 351 L190 379 L167 383 M224 351 L229 378 L251 382 M319 353 L313 379 L290 383 M420 349 L425 378 L448 382" fill="none" stroke="#174b35" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M153 232 Q115 254 95 226 Q87 214 91 197" fill="none" stroke="#174b35" strokeWidth="9" strokeLinecap="round"/>
              <path d="M166 151 Q210 110 277 133" fill="none" stroke="#8dbb91" strokeWidth="7" opacity=".5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="stage-star stage-star-a" /><div className="stage-star stage-star-b" /><div className="stage-star stage-star-c" />
        </div>
        <div className="stage-topline"><span><i /> THE INDIAN IPO UNIVERSE</span><span>RESEARCH / UNDERSTAND / TRACK</span></div>
        <div className="stage-center">
          <div className="stage-kicker"><span>YOUR MARKET, IN FOCUS</span><b>✳</b><span>EST. FOR CURIOUS MINDS</span></div>
          <h1>See beyond<br /><em>the listing.</em></h1>
          <p>Every IPO has a story. Find the dates, follow the signals, and understand the details — all in one place.</p>
          <div className="stage-actions">
            <Link href="/explorer" className="stage-cta stage-cta-primary">Explore IPOs <span>↗</span></Link>
            <Link href="/calendar" className="stage-cta stage-cta-ghost">Open the calendar <span>↗</span></Link>
          </div>
          <div className="stage-scroll-cue"><span /> SCROLL TO EXPLORE</div>
        </div>
        <Link href="/gmp" className="stage-float stage-float-left">
          <span className="stage-float-index">01 / MARKET SIGNAL</span><span className="stage-float-icon">↗</span>
          <strong>GMP tracker</strong><small>Unofficial market sentiment</small><i>Explore tracker ↗</i>
        </Link>
        <Link href="/compare" className="stage-float stage-float-right">
          <span className="stage-float-index">02 / SIDE BY SIDE</span><span className="stage-float-icon">⌁</span>
          <strong>Compare IPOs</strong><small>Put the details in perspective</small><i>Compare companies ↗</i>
        </Link>
        <div className="stage-orbit-label stage-label-top">INDIA <b>·</b> PRIMARY MARKET</div>
        <div className="stage-orbit-label stage-label-bottom">CURIOUS BY NATURE <b>✳</b> INFORMED BY DATA</div>
        <div className="stage-bottomline"><span>IPO RADAR®</span><span>THE MARKET DOESN’T STAND STILL. NEITHER SHOULD YOUR CURIOSITY.</span><span>SCROLL ↓</span></div>
      </section>

      <section className="radar-market" id="ipo-market">
        <div className="section-heading">
          <div><div className="eyebrow">WHAT’S HAPPENING</div><h2>IPO market watch<span>.</span></h2><p>Follow the journey from upcoming issues to newly listed companies.</p></div>
          <Link href="/calendar" className="text-link">Full IPO calendar <span>↗</span></Link>
        </div>
        <div className="market-tabs" role="tablist" aria-label="IPO market status">
          {['Upcoming', 'Ongoing', 'Listed'].map((tab) => <button key={tab} role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)} className={activeTab === tab ? 'market-tab active' : 'market-tab'}>{tab}<span>{activeTab === tab ? total.toLocaleString('en-IN') : ''}</span></button>)}
        </div>
        <div className="ipo-list">
          {loading ? <div className="market-message">Loading the latest IPO records…</div> : feedError ? <div className="market-message error">{feedError}</div> : ipos.length ? ipos.map((ipo, index) => (
            <Link key={ipo.id} href={`/ipo/${encodeURIComponent(ipo.slug || ipo.id)}`} className="ipo-row">
              <span className="ipo-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="ipo-company"><strong>{ipo.company_name}</strong><small>{ipo.symbol || 'Indian IPO'}{ipo.data_status === 'unverified' ? ' · Source data unverified' : ''}</small></span>
              <span className="ipo-dates"><small>{activeTab === 'Listed' ? 'LISTED' : activeTab === 'Ongoing' ? 'ISSUE PERIOD' : 'OPENS'}</small><strong>{activeTab === 'Listed' ? shortDate(ipo.listing_date) : shortDate(ipo.open_date)}{activeTab !== 'Listed' && ipo.close_date ? ` – ${shortDate(ipo.close_date)}` : ''}</strong></span>
              <span className="ipo-price"><small>PRICE BAND</small><strong>{ipo.price_band || 'To be announced'}</strong></span>
              <span className="ipo-arrow">↗</span>
            </Link>
          )) : <div className="market-empty"><div className="empty-mark">◎</div><strong>No {activeTab.toLowerCase()} IPOs in this view.</strong><p>Try another market view or open the full calendar for more records.</p><Link href="/calendar" className="text-link">Open IPO calendar ↗</Link></div>}
        </div>
        <div className="market-foot"><span>{loading ? 'Updating records…' : `Showing ${ipos.length} of ${total.toLocaleString('en-IN')} records in this view`}</span><span>Dates and issue details may change. Check each IPO’s source information.</span></div>
      </section>

      <section className="radar-tools">
        <div className="section-heading"><div><div className="eyebrow">YOUR IPO TOOLKIT</div><h2>From first look<br />to informed view<span>.</span></h2></div><p className="tools-intro">No finance degree needed. Start with the question you want answered.</p></div>
        <div className="tool-grid">
          <Link href="/gmp" className="tool-card tool-featured"><span className="tool-number">01 / MARKET SENTIMENT</span><span className="tool-icon">↗</span><h3>What’s the market expecting?</h3><p>Compare unofficial GMP quotes from multiple sources and see how they change over time.</p><span className="tool-cta">Explore GMP tracker ↗</span></Link>
          <Link href="/analyzer" className="tool-card"><span className="tool-number">02 / QUICK CALCULATOR</span><span className="tool-icon">⌁</span><h3>What could the numbers look like?</h3><p>Estimate possible listing scenarios using an issue price and a GMP value.</p><span className="tool-cta">Open IPO analyzer ↗</span></Link>
          <Link href="/compare" className="tool-card"><span className="tool-number">03 / SIDE BY SIDE</span><span className="tool-icon">▤</span><h3>How do two IPOs compare?</h3><p>Put issue details, dates and available performance data next to each other.</p><span className="tool-cta">Compare IPOs ↗</span></Link>
          <Link href="/watchlist" className="tool-card"><span className="tool-number">04 / YOUR SHORTLIST</span><span className="tool-icon">☆</span><h3>Keep an eye on your picks.</h3><p>Save IPOs you’re following and add your own notes in a personal watchlist.</p><span className="tool-cta">Build your watchlist ↗</span></Link>
        </div>
      </section>

      <section className="radar-explain"><div className="explain-inner"><div><div className="eyebrow">A BETTER WAY TO FOLLOW IPOs</div><h2>Less noise.<br /><em>More understanding.</em></h2></div><div className="explain-copy"><p>IPO RADAR brings market activity and company information together, so you can spend less time jumping between pages and more time understanding what matters.</p><div className="explain-points"><span><b>01</b> Find what’s coming</span><span><b>02</b> Read the available signals</span><span><b>03</b> Make your own call</span></div><Link href="/how-it-works" className="button-light">See how IPO RADAR works ↗</Link></div></div></section>
      <section className="radar-disclaimer"><span>IPO RADAR</span><p>GMP is unofficial market sentiment, not a confirmed listing price. Information can be incomplete or change. Always review the source and do your own research.</p><Link href="/data-sources">Understand our data ↗</Link></section>
    </main>
  );
}
