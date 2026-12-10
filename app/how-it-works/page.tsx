import Link from 'next/link';

const steps = [
  {
    number: '01',
    title: 'Discover upcoming IPOs',
    description:
      'Browse IPO listings, explore different markets and review important issue dates.',
    detail: 'IPO Calendar · IPO Explorer',
  },
  {
    number: '02',
    title: 'Research the company',
    description:
      'Understand the business, issue size, price band, financial performance, strengths and risks.',
    detail: 'IPO Details · Learn',
  },
  {
    number: '03',
    title: 'Study market indicators',
    description:
      'Review subscription categories and unofficial GMP indicators. Remember that GMP is not guaranteed listing performance.',
    detail: 'Subscription · GMP Tracker',
  },
  {
    number: '04',
    title: 'Analyse the opportunity',
    description:
      'Use the IPO analyzer to explore possible listing scenarios and estimated investment outcomes.',
    detail: 'IPO Analyzer',
  },
  {
    number: '05',
    title: 'Track your activity',
    description:
      'Keep records of your applications, investments and IPOs you want to follow.',
    detail: 'Portfolio · Watchlist · Dashboard',
  },
];

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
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
            {steps.map((step, index) => (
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
                  <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#28734d]">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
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

      <footer className="border-t border-[#deded4] px-6 py-8 text-center text-xs text-[#92938a]">
        IPO RADAR · Research. Understand. Track.
      </footer>
    </main>
  );
}