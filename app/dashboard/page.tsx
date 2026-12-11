
import Link from 'next/link';

const stats = [
  { label: 'Watchlist', value: '—', note: 'IPOs being tracked' },
  { label: 'Applications', value: '—', note: 'Applications recorded' },
  { label: 'Portfolio value', value: '—', note: 'Your tracked investments' },
  { label: 'Total gain / loss', value: '—', note: 'Based on your entries' },
];

const quickLinks = [
  { label: 'IPO Calendar', href: '/calendar' },
  { label: 'My Watchlist', href: '/watchlist' },
  { label: 'My Portfolio', href: '/portfolio' },
  { label: 'IPO Analyzer', href: '/analyzer' },
  { label: 'Allotment Information', href: '/allotment' },
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              Your workspace
            </p>
            <h1 className="text-4xl font-black tracking-tight md:text-5xl">
              Investor Dashboard
            </h1>
            <p className="mt-3 max-w-xl text-[#77786f]">
              Your IPO activity, investments and research in one place.
            </p>
          </div>

          <Link
            href="/explorer"
            className="bg-[#28734d] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1e5c3c]"
          >
            Explore IPOs →
          </Link>
        </div>

        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="border border-[#deded4] bg-white p-6"
            >
              <p className="text-sm font-medium text-[#77786f]">
                {stat.label}
              </p>
              <p className="mt-4 text-3xl font-black">{stat.value}</p>
              <p className="mt-2 text-xs text-[#92938a]">{stat.note}</p>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-[#92938a]">
                Preview · Data connection pending
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="border border-[#deded4] bg-white p-7 lg:col-span-2">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Activity
                </p>
                <h2 className="mt-2 text-2xl font-black">
                  Recent activity
                </h2>
              </div>
              <span className="text-xs text-[#92938a]">Activity feed preview</span>
            </div>

            <div className="border-l-2 border-[#28734d] bg-[#f7f6f1] p-5">
              <h3 className="font-bold">
                Your IPO activity will appear here
              </h3>
              <p className="mt-2 text-sm text-[#77786f]">
                Track applications, investments and watchlist updates from one
                place.
              </p>
            </div>

            <p className="mt-6 text-xs leading-6 text-[#92938a]">
              Personal activity history and dashboard summaries will be
              connected to your account during the backend integration phase.
            </p>
          </section>

          <section className="border border-[#deded4] bg-white p-7">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Quick access
            </p>
            <h2 className="mb-6 mt-2 text-2xl font-black">Your tools</h2>

            <div className="space-y-3">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between border-b border-[#e9e9e1] py-3 text-sm font-semibold transition hover:text-[#28734d]"
                >
                  {item.label}
                  <span>→</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-8 border border-[#deded4] bg-[#eeeee6] p-6">
          <p className="text-sm font-bold">A note about your data</p>
          <p className="mt-2 text-sm leading-6 text-[#77786f]">
            This dashboard currently displays preview information, not live
            account statistics. Your existing account, watchlist and portfolio
            features will be connected to the dashboard summaries during the
            backend integration phase.
          </p>
        </div>
      </div>
    </main>
  );
}
