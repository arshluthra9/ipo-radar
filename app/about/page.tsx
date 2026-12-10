import Link from 'next/link';

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-20 md:py-28">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
          About IPO RADAR
        </p>

        <h1 className="mt-6 max-w-4xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
          Better research.
          <br />
          <span className="text-[#28734d]">Clearer decisions.</span>
        </h1>

        <p className="mt-8 max-w-2xl text-lg leading-8 text-[#77786f]">
          IPO RADAR is designed to make IPO research easier to understand. From
          upcoming public issues to company fundamentals, subscription activity
          and listing information, our goal is to bring important information
          together in one place.
        </p>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/calendar"
            className="bg-[#28734d] px-7 py-4 text-sm font-bold text-white hover:bg-[#1e5c3c]"
          >
            Explore IPO Calendar →
          </Link>
          <Link
            href="/learn"
            className="border border-[#deded4] px-7 py-4 text-sm font-bold hover:border-[#28734d]"
          >
            Learn about IPOs
          </Link>
        </div>
      </section>

      <section className="border-y border-[#deded4] bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-3">
          {[
            {
              number: '01',
              title: 'Research',
              description:
                'Explore IPO details, issue information, company fundamentals and important dates.',
            },
            {
              number: '02',
              title: 'Understand',
              description:
                'Study subscription trends, valuation indicators and unofficial GMP information with appropriate context.',
            },
            {
              number: '03',
              title: 'Track',
              description:
                'Organise your watchlist, applications and investment records in one workspace.',
            },
          ].map((item) => (
            <div key={item.number}>
              <p className="text-sm font-black text-[#28734d]">{item.number}</p>
              <h2 className="mt-4 text-2xl font-black">{item.title}</h2>
              <p className="mt-4 leading-7 text-[#77786f]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              Our approach
            </p>
            <h2 className="mt-4 text-3xl font-black md:text-4xl">
              Information first. Hype last.
            </h2>
          </div>

          <div className="space-y-5 leading-8 text-[#77786f]">
            <p>
              IPO RADAR aims to present market information in a structured,
              accessible and transparent format.
            </p>
            <p>
              We distinguish verified information from estimates and unofficial
              indicators. Where information is unavailable, it should be clearly
              marked rather than invented.
            </p>
            <p>
              IPO RADAR is an information and research platform, not an
              investment adviser. Every investor should evaluate risks and make
              independent decisions.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#deded4] px-6 py-8 text-center text-xs text-[#92938a]">
        IPO RADAR · See the opportunity. Understand the risk.
      </footer>
    </main>
  );
}
