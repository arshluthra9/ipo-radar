
import Link from 'next/link';

export default function DisclaimerPage() {
  return (
    <main className="min-h-screen radar-interior radar-legal radar-content bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
          Legal information
        </p>

        <h1 className="mt-5 text-4xl font-black md:text-6xl">
          Disclaimer
        </h1>

        <p className="mt-5 text-sm text-[#92938a]">
          Last updated: December 2026
        </p>

        <div className="mt-10 border-l-4 border-[#28734d] bg-white p-6">
          <p className="font-bold">Important notice</p>
          <p className="mt-3 leading-7 text-[#77786f]">
            IPO RADAR is an informational and educational platform. It does not
            provide investment advice, recommendations, guarantees or
            assurances of returns.
          </p>
        </div>

        <div className="mt-12 space-y-10 leading-8 text-[#686b62]">
          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              1. No investment advice
            </h2>
            <p className="mt-3">
              Information on IPO RADAR is provided for general research and
              educational purposes. Nothing on this website should be treated
              as a recommendation to apply for, buy, hold or sell any
              investment.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              2. Investment risks
            </h2>
            <p className="mt-3">
              Investments in IPOs and securities involve market risks,
              including the possibility of losing some or all of the invested
              capital. Past performance and historical trends do not guarantee
              future results.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              3. Grey Market Premium (GMP)
            </h2>
            <p className="mt-3">
              GMP information is unofficial and may be based on informal
              market observations. It is not an official exchange figure,
              regulator-approved valuation or guaranteed indication of listing
              price. GMP may be inaccurate, unavailable or change rapidly.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              4. Data accuracy and availability
            </h2>
            <p className="mt-3">
              We aim to use reliable sources, but IPO information, financial
              figures, subscription data, dates and market indicators may be
              delayed, incomplete or subject to correction. Always verify
              important information using official exchange filings,
              prospectuses, registrar websites and regulatory sources.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              5. Calculators and estimates
            </h2>
            <p className="mt-3">
              Calculations and projections are illustrative and depend on the
              information entered by users. They do not predict actual listing
              prices, allotment outcomes or investment returns.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              6. External websites
            </h2>
            <p className="mt-3">
              Links to third-party websites are provided for convenience.
              IPO RADAR does not control those websites and is not responsible
              for their content, availability or privacy practices.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              7. Independent decisions
            </h2>
            <p className="mt-3">
              Users should read official offer documents, understand the
              associated risks and consult a qualified financial professional
              if needed before making investment decisions.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              8. Contact
            </h2>
            <p className="mt-3">
              For questions about this disclaimer, please use the contact
              details provided on the website once our contact channel is
              established.
            </p>
          </section>
        </div>

        <div className="mt-14 flex flex-wrap gap-6 border-t border-[#deded4] pt-8">
          <Link href="/contact" className="text-sm font-bold text-[#28734d] hover:underline">
            Contact IPO RADAR
          </Link>
          <Link href="/terms" className="text-sm font-bold text-[#28734d] hover:underline">
            Terms of Use
          </Link>
          <Link
            href="/"
            className="text-sm font-bold text-[#28734d] hover:underline"
          >
            Back to IPO RADAR
          </Link>

          <Link
            href="/privacy"
            className="text-sm font-bold text-[#28734d] hover:underline"
          >
            Privacy Policy
          </Link>

          <Link
            href="/about"
            className="text-sm font-bold text-[#28734d] hover:underline"
          >
            About IPO RADAR
          </Link>
        </div>
      </div>
    </main>
  );
}
