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
      <section className="radar-hero">
        <div className="hero-atmosphere" aria-hidden="true"><span className="hero-orb hero-orb-one" /><span className="hero-orb hero-orb-two" /><span className="hero-orb hero-orb-three" /><span className="hero-ring hero-ring-one" /><span className="hero-ring hero-ring-two" /><span className="hero-beam" /><span className="hero-particles" /><span className="hero-orbit-dot hero-orbit-dot-one" /><span className="hero-orbit-dot hero-orbit-dot-two" /></div>
        <div className="radar-hero-inner">
          <div className="radar-hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> INDIA IPO MARKET <span className="hero-eyebrow-divider">/</span> YOUR RESEARCH DESK</div>
            <h1>See the market<br /><em>in a new light.</em></h1>
            <p className="radar-hero-intro">A more beautiful way to follow India’s IPO market. Discover what’s opening, explore the signals, and find the details that matter.</p>
            <div className="radar-hero-actions">
              <Link href="/calendar" className="button-primary">Explore the market <span>↗</span></Link>
              <Link href="/explorer" className="button-secondary">Discover IPOs <span>↗</span></Link>
            </div>
            <div className="radar-proof"><span><b>01</b> Discover</span><span><b>02</b> Understand</span><span><b>03</b> Track</span></div>
          </div>
          <div className="radar-hero-art" aria-label="Illustration of IPO market activity">
            <div className="art-topline"><span>THE PRIMARY MARKET</span><span className="art-live"><i /> INDIA</span></div><div className="art-floating-label art-label-one"><span>LIVE RADAR</span><b>●</b></div>
            <div className="art-heading">A clearer view<br />of the market.</div>
            <div className="art-chart">
              <div className="chart-grid"><i /><i /><i /><i /></div>
              <svg viewBox="0 0 440 150" role="img" aria-label="Illustrative rising market line"><defs><linearGradient id="radar-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a8c7a9" stopOpacity=".42"/><stop offset="1" stopColor="#a8c7a9" stopOpacity="0"/></linearGradient></defs><path d="M0 124 C28 116 35 104 63 110 S103 90 130 98 S170 74 196 84 S235 65 258 70 S300 40 327 53 S370 25 395 34 S420 15 440 8 L440 150 L0 150Z" fill="url(#radar-fill)"/><path d="M0 124 C28 116 35 104 63 110 S103 90 130 98 S170 74 196 84 S235 65 258 70 S300 40 327 53 S370 25 395 34 S420 15 440 8" fill="none" stroke="#b6d7b5" strokeWidth="3" strokeLinecap="round"/></svg>
            </div>
            <div className="art-bottom"><span>RESEARCH WITH CONTEXT</span><span>IPO RADAR / 2026</span></div>
            <div className="art-stamp">IN<br />FOCUS</div><div className="art-float-card art-float-card-one"><small>MARKET PULSE</small><strong>On the move <i>↗</i></strong><span>Follow IPO activity</span></div><div className="art-float-card art-float-card-two"><small>YOUR RESEARCH DESK</small><strong>Discover <em>what matters.</em></strong></div>
          </div>
        </div>
        <div className="radar-ticker"><span>BUILT FOR THE INDIAN IPO MARKET</span><span>Clear data. Useful context. Better questions.</span><span>RESEARCH · UNDERSTAND · TRACK</span></div>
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
