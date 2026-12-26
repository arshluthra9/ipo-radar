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
      <section className="radar-hero reference-hero">
        <div className="reference-sky" aria-hidden="true">
          <div className="reference-sun-glow" />
          <div className="reference-chartline"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
          <div className="reference-city">
            <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
          </div>
          <svg className="reference-landscape" viewBox="0 0 1600 570" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
              <linearGradient id="mountain-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ba99b"/><stop offset=".38" stopColor="#456b5b"/><stop offset="1" stopColor="#173d2d"/></linearGradient>
              <linearGradient id="cloud-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff"/><stop offset="1" stopColor="#d8e9e1"/></linearGradient>
              <linearGradient id="bull-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d8d7c"/><stop offset=".38" stopColor="#294c3d"/><stop offset="1" stopColor="#102b21"/></linearGradient>
              <linearGradient id="horn-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffef2"/><stop offset="1" stopColor="#b9cbbd"/></linearGradient>
            </defs>
            <path d="M0 430 Q180 340 340 385 T700 350 T1060 370 T1600 310 V570 H0Z" fill="#b6d0c2" opacity=".5"/>
            <path d="M0 500 L250 410 410 445 640 350 800 415 1030 320 1240 380 1450 270 1600 320 V570 H0Z" fill="url(#mountain-fill)" opacity=".55"/>
            <path d="M0 510 Q250 420 440 458 Q650 370 835 440 Q1050 350 1230 420 Q1410 320 1600 380 V570 H0Z" fill="#315b48"/>
            <path d="M0 530 Q250 455 450 490 Q700 405 920 480 Q1140 390 1330 455 Q1490 400 1600 430 V570 H0Z" fill="#183e2d"/>
            <g fill="url(#cloud-fill)" opacity=".94">
              <path d="M0 475 Q30 425 82 448 Q104 390 166 423 Q206 380 255 428 Q315 414 337 470 Q380 485 384 530 H0Z"/>
              <path d="M1000 490 Q1030 440 1080 465 Q1110 400 1170 440 Q1220 385 1275 435 Q1335 410 1360 470 Q1430 445 1465 490 Q1530 465 1600 500 V570 H1000Z"/>
              <path d="M440 530 Q475 480 530 505 Q575 450 640 500 Q700 465 750 520 Q810 500 840 545 H400Z"/>
            </g>
            <g fill="#8fc7a5" opacity=".9">
              <path d="M180 435 V340 H205 V435 M222 430 V300 H250 V430 M270 430 V365 H290 V430 M315 435 V280 H345 V435 M365 440 V325 H385 V440 M420 440 V250 H450 V440 M470 445 V330 H490 V445 M520 450 V290 H550 V450 M580 450 V360 H600 V450 M630 445 V315 H650 V445 M690 450 V275 H720 V450 M760 455 V340 H780 V455 M820 450 V300 H850 V450 M900 450 V250 H930 V450 M970 450 V330 H995 V450 M1040 450 V280 H1070 V450 M1120 455 V345 H1140 V455 M1190 450 V300 H1220 V450 M1270 455 V255 H1300 V455 M1350 455 V330 H1370 V455" />
            </g>
            <path d="M1260 330 L1460 90" fill="none" stroke="#3fc879" strokeWidth="22" strokeLinecap="round" opacity=".85"/>
            <path d="M1400 92 L1485 58 L1474 151Z" fill="#3fc879"/>
            <g transform="translate(775 112)">
              <ellipse cx="230" cy="370" rx="245" ry="34" fill="#0d2b20" opacity=".24"/>
              <path d="M62 173 C34 149 21 116 35 81 C56 113 77 122 102 124 C108 89 131 57 163 43 C147 81 151 111 174 132 C229 103 307 108 362 135 C401 154 425 177 462 183 L510 158 L550 171 L578 199 L560 238 L525 257 L485 244 L465 284 L449 363 L414 363 L411 285 L357 295 L340 370 L306 370 L310 288 L235 278 L215 367 L179 367 L185 269 L136 247 L117 296 L82 286 L94 220Z" fill="url(#bull-fill)" stroke="#183c2c" strokeWidth="8" strokeLinejoin="round"/>
              <path d="M478 175 C482 135 510 108 547 102 C527 128 524 148 538 169 M497 178 C520 143 553 133 586 146 C556 158 541 179 540 202" fill="none" stroke="url(#horn-fill)" strokeWidth="17" strokeLinecap="round"/>
              <path d="M535 218 Q566 202 589 222 Q569 249 536 244" fill="#cbd8ce" stroke="#173b2b" strokeWidth="6"/>
              <path d="M512 190 L525 188" stroke="#e8f2e8" strokeWidth="7" strokeLinecap="round"/>
              <circle cx="516" cy="190" r="5" fill="#142a20"/>
              <path d="M120 149 Q82 102 50 105 M128 153 Q100 115 84 120" fill="none" stroke="#173a2b" strokeWidth="14" strokeLinecap="round"/>
              <path d="M181 365 L174 400 L146 407 M215 366 L222 400 L252 407 M309 369 L301 403 L274 410 M416 364 L424 400 L454 406" fill="none" stroke="#183c2c" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M96 217 Q62 258 35 228 Q21 211 31 185" fill="none" stroke="#183c2c" strokeWidth="12" strokeLinecap="round"/>
              <path d="M171 139 Q240 95 315 130" fill="none" stroke="#9db8a6" strokeWidth="10" opacity=".38" strokeLinecap="round"/>
              <path d="M240 148 Q295 125 346 158 M198 174 Q255 152 291 171" fill="none" stroke="#0e2e22" strokeWidth="8" opacity=".5" strokeLinecap="round"/>
            </g>
          </svg>
        </div>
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
        <div className="reference-card reference-ipo"><strong>Lalbaba Engineering</strong><b>₹400 – 422</b><small>NSE · BSE <i>Upcoming</i></small></div>
        <div className="reference-card reference-gmp"><small>GMP</small><b>+36.47%</b><span>↗</span></div>
        <div className="reference-theme"><span>●</span><div><b>Light Green</b><small>Clean, airy, vibrant</small></div></div>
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
