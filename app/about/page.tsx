
import Link from 'next/link';

export default function AboutPage() {
  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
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
            className="rounded-full bg-[#16a34a] px-7 py-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.18)] transition hover:-translate-y-0.5 hover:bg-[#08783a]"
          >
            Explore IPO Calendar →
          </Link>
          <Link
            href="/learn"
            className="rounded-full border border-[#dce8df] bg-white px-7 py-4 text-sm font-bold text-[#24583a] transition hover:border-[#16a34a] hover:bg-[#edf5ef]"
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
            <div key={item.number} className="rounded-2xl border border-[#dce8df] bg-[#fbfdfb] p-7 shadow-[0_8px_28px_rgba(30,75,44,0.045)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(30,75,44,0.09)]">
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

      <section className="border-t border-[#deded4] bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              The person behind the platform
            </p>

            <h2 className="mt-5 text-3xl font-black md:text-5xl">
              Founder &amp; Creator
            </h2>

            <div className="mt-8 rounded-2xl border border-[#dce8df] bg-[#f4f8f5] p-6">
              <h3 className="text-2xl font-black md:text-3xl">
                Arshpreet Singh Luthra
              </h3>

              <p className="mt-2 text-sm font-bold uppercase tracking-wider text-[#28734d]">
                Founder · Designer · Developer
              </p>
            </div>

            <p className="mt-8 max-w-2xl text-base leading-8 text-[#77786f]">
              IPO RADAR was envisioned, designed and developed by Arshpreet
              Singh Luthra with the aim of making IPO research more accessible,
              organised and understandable. The platform brings research,
              market information and investment tracking together in one place.
            </p>

            <p className="mt-5 text-sm font-medium text-[#686b62]">
              An independent project built with a focus on clarity,
              transparency and informed research.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
