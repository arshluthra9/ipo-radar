'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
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
  const bullMountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = bullMountRef.current;
    if (!mount) return;
    const addBull = () => {
      if (!mount.isConnected || mount.querySelector('model-viewer')) return;
      const model = document.createElement('model-viewer');
      model.setAttribute('src', 'https://cdn.mint.gg/owned-artifacts/ecdd219add6a80c23097696a99456c0d2043af651e1fb0893d1a793ae4d44783');
      model.setAttribute('alt', 'Realistic three-dimensional bull');
      model.setAttribute('auto-rotate', '');
      model.setAttribute('rotation-per-second', '5deg');
      model.setAttribute('disable-zoom', '');
      model.setAttribute('shadow-intensity', '0.9');
      model.setAttribute('exposure', '1.05');
      model.setAttribute('camera-orbit', '0deg 72deg 105%');
      model.setAttribute('interaction-prompt', 'none');
      model.style.width = '100%';
      model.style.height = '100%';
      model.style.background = 'transparent';
      model.style.setProperty('--poster-color', 'transparent');
      mount.appendChild(model);
    };
    if (customElements.get('model-viewer')) addBull();
    else {
      let script = document.querySelector<HTMLScriptElement>('script[data-ipo-model-viewer]');
      if (!script) {
        script = document.createElement('script');
        script.type = 'module';
        script.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
        script.dataset.ipoModelViewer = 'true';
        document.head.appendChild(script);
      }
      script.addEventListener('load', addBull, { once: true });
      customElements.whenDefined('model-viewer').then(addBull);
    }
    return () => { mount.replaceChildren(); };
  }, []);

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
      <section className="radar-hero reference-hero">
        <div className="reference-sky" aria-hidden="true">
          <div className="reference-sun-glow" />
          <div className="reference-chartline"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div><div className="reference-growth-arrow" aria-hidden="true"><svg viewBox="0 0 220 240"><path d="M18 210 C70 166 102 132 185 34" fill="none" stroke="#35bd77" strokeWidth="15" strokeLinecap="round"/><path d="M139 35 L190 20 L188 76" fill="none" stroke="#35bd77" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
          <div className="reference-city">
            <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
          </div>
          <div className="reference-depth" aria-hidden="true">
            <div className="depth-haze" />
            <div className="depth-ridge depth-ridge-back" />
            <div className="depth-ridge depth-ridge-mid" />
            <div className="depth-ridge depth-ridge-front" />
            <div className="depth-ground" />
            <div className="depth-market-rise"><span /><span /><span /><span /><span /><span /><span /></div>
          </div>
        </div>
        <div className="reference-rock" aria-hidden="true" /><div className="reference-bull-stage" ref={bullMountRef} aria-label="Three-dimensional bull visual" />
        <div className="reference-content">
          <div className="reference-pill"><span /> India’s Premier IPO Intelligence Platform</div>
          <h1>IPO <em>RADAR</em></h1>
          <h2>See the opportunity.<br /><span>Understand the risk.</span></h2>
          <p>Track upcoming IPOs, monitor GMP, analyse listing performance and make informed decisions.</p>
          <div className="reference-actions">
            <Link href="/explorer" className="reference-primary">Explore IPOs <span>→</span></Link>
            <Link href="/gmp" className="reference-secondary"><span>▥</span> Track GMP</Link>
          </div>
        </div>
        <div className="reference-card reference-ipo"><strong>Lalsaba Engineering</strong><div className="reference-ipo-price"><b>₹400–422</b><i>Upcoming</i></div><small>Illustrative IPO price band</small></div>
        <div className="reference-card reference-gmp"><strong>GMP</strong><b>+36.47%</b><small>Illustrative example · Unofficial</small><span aria-hidden="true">↗</span></div>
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
