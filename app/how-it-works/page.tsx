
import Link from 'next/link';

const steps = [
  {
    number: '01',
    title: 'Discover upcoming IPOs',
    description:
      'Browse Indian IPO listings and review important issue dates, issue details and current market activity.',
    links: [
      { label: 'IPO Calendar', href: '/calendar' },
      { label: 'IPO Explorer', href: '/explorer' },
    ],
  },
  {
    number: '02',
    title: 'Research the company',
    description:
      'Understand the business, issue size, price band, financial performance, strengths and risks.',
    links: [
      { label: 'Browse IPO details', href: '/explorer' },
      { label: 'Learning Centre', href: '/learn' },
    ],
  },
  {
    number: '03',
    title: 'Study market indicators',
    description:
      'Review subscription categories and unofficial GMP indicators. Remember that GMP is not guaranteed listing performance.',
    links: [
      { label: 'Subscription', href: '/subscription' },
      { label: 'GMP Tracker', href: '/gmp' },
    ],
  },
  {
    number: '04',
    title: 'Analyse the opportunity',
    description:
      'Use the IPO analyzer to explore possible listing scenarios and estimated investment outcomes.',
    links: [{ label: 'IPO Analyzer', href: '/analyzer' }],
  },
  {
    number: '05',
    title: 'Track your activity',
    description:
      'Keep records of your investments and IPOs you want to follow.',
    links: [
      { label: 'Portfolio', href: '/portfolio' },
      { label: 'Watchlist', href: '/watchlist' },
      { label: 'Dashboard', href: '/dashboard' },
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-20 md:py-24">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
          The IPO RADAR process
        </p>

        <h1 className="mt-6 max-w-4xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
          From discovery
          <br />
          to <span className="text-[#28734d]">informed tracking.</span>
        </h1>

        <p className="mt-7 max-w-2xl text-lg leading-8 text-[#77786f]">
          A simple research workflow to help you explore IPOs, understand
          available information and organise your investment activity.
        </p>
      </section>

      <section className="border-y border-[#deded4] bg-white">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <div className="space-y-0">
            {steps.map((step) => (
              <div
                key={step.number}
                className="grid gap-5 border-b border-[#e8e8e0] py-10 md:grid-cols-[90px_1fr]"
              >
                <div className="text-2xl font-black text-[#28734d]">
                  {step.number}
                </div>

                <div>
                  <h2 className="text-2xl font-black">{step.title}</h2>

                  <p className="mt-4 max-w-2xl leading-7 text-[#77786f]">
                    {step.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    {step.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="border border-[#deded4] px-4 py-2 text-xs font-bold text-[#28734d] transition-colors hover:border-[#28734d] hover:bg-[#f7f6f1]"
                      >
                        {link.label} →
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[#deded4] bg-white">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Automatic data updates
          </p>
          <h2 className="mt-4 text-3xl font-black">How the tracker stays updated.</h2>
          <p className="mt-5 max-w-3xl leading-8 text-[#77786f]">
            IPO RADAR runs its data collection in the background. You do not need to upload GMP figures or refresh the IPO list every day.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="border-l-2 border-[#28734d] pl-5">
              <h3 className="font-bold">GMP collection · every 4 hours</h3>
              <p className="mt-2 text-sm leading-6 text-[#77786f]">
                The collector checks the currently enabled automatic sources, matches IPO names and stores changed quotes. Eight sources are currently treated as reliable automatic sources; other sources may be paused or manual-only. The tracker shows source timestamps and freshness.
              </p>
            </div>
            <div className="border-l-2 border-[#28734d] pl-5">
              <h3 className="font-bold">IPO master refresh · daily</h3>
              <p className="mt-2 text-sm leading-6 text-[#77786f]">
                Scheduled discovery checks for newly announced Indian IPOs and refreshes eligible records. Newly found information may remain unverified until it can be checked against a reliable source.
              </p>
            </div>
            <div className="border-l-2 border-[#28734d] pl-5">
              <h3 className="font-bold">Subscription refresh · every 2 minutes</h3>
              <p className="mt-2 text-sm leading-6 text-[#77786f]">
                Subscription figures are refreshed when current issue data is available from monitored sources. Values can be delayed, so check the source and timestamp before relying on them.
              </p>
            </div>
          </div>
          <p className="mt-7 text-xs leading-6 text-[#77786f]">
            Some sources remain paused or manual-only. Routine daily uploads are not required, but an administrator can review source failures, unmatched IPO names and large differences between quotes.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="border border-[#deded4] bg-[#eeeee6] p-8 md:p-12">
          <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Important to understand
          </p>

          <h2 className="mt-4 text-3xl font-black">
            Research is not a guarantee.
          </h2>

          <p className="mt-5 max-w-3xl leading-8 text-[#77786f]">
            IPO investments carry risks. Grey Market Premium is unofficial,
            subscription figures can change, and an IPO analyzer only calculates
            scenarios based on the information entered. None of these indicators
            guarantees allotment or listing gains.
          </p>

          <Link
            href="/learn"
            className="mt-8 inline-block bg-[#28734d] px-7 py-4 text-sm font-bold text-white hover:bg-[#1e5c3c]"
          >
            Explore learning centre →
          </Link>
        </div>
      </section>
    </main>
  );
}
