
export default function AllotmentPage() {
  const steps = [
    {
      number: '01',
      title: 'Identify the IPO registrar',
      description:
        'Find the registrar named in the IPO offer documents or official exchange announcement.',
    },
    {
      number: '02',
      title: 'Visit its official website',
      description:
        'Open the registrar website directly. Avoid unofficial links shared through messages or advertisements.',
    },
    {
      number: '03',
      title: 'Check your application',
      description:
        'Follow the registrar instructions and enter your details only on its verified official portal.',
    },
    {
      number: '04',
      title: 'Verify the result',
      description:
        'Confirm the published allotment status and check your bank or demat account for the corresponding updates.',
    },
  ];

  return (
    <main className="min-h-screen radar-interior radar-content bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
          Investor tools / Allotment
        </p>

        <h1 className="mt-5 text-4xl font-semibold tracking-[-1.8px] sm:text-6xl">
          IPO Allotment
          <br />
          <span className="font-serif font-normal italic text-[#28734d]">
            Find your allotment status.
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-7 text-[#686b62]">
          Use the official registrar website to check your application. IPO RADAR guides you to the right place but does not fetch or display individual allotment results.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_0.8fr]">
          <div className="border border-[#deded4] p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Official allotment links
            </p>

            <h2 className="mt-4 text-2xl font-semibold">
              Your result is published by the registrar.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#686b62]">
              The official registrar publishes the allotment result after the
              allotment process. This is a guide, not an integrated allotment checker. IPO RADAR does not retrieve, store or verify individual application results.
            </p>

            <div className="mt-8 border border-[#d4d4c9] bg-[#eeede6] p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">
                Official document portals
              </p>

              <h3 className="mt-3 text-lg font-semibold">
                Find the registrar in the offer document.
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#77796f]">
                Open the IPO&apos;s RHP or prospectus and look for the registrar to the issue under General Information. Use the exchange or regulator portals below to locate official offer documents.
              </p>

              <div className="mt-5 space-y-3 border-t border-[#d4d4c9] pt-4 text-sm">
                <a href="https://www.sebi.gov.in/filings/public-issues.html" target="_blank" rel="noopener noreferrer" className="block font-semibold text-[#28734d] underline">SEBI — Public Issue Filings ↗</a>
                <a href="https://www.nse.in/static/investor-relations/offer-documents" target="_blank" rel="noopener noreferrer" className="block font-semibold text-[#28734d] underline">NSE — Offer Documents ↗</a>
                <a href="https://www.bseindia.com/markets/PublicIssues/IPOIssues_new.aspx?id=1&Type=p" target="_blank" rel="noopener noreferrer" className="block font-semibold text-[#28734d] underline">BSE — Public Issues ↗</a>
              </div>
            </div>

            <div className="mt-7 border-t border-[#deded4] pt-6">
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#28734d]">
                Your privacy matters
              </p>

              <p className="mt-3 text-sm leading-7 text-[#686b62]">
                IPO RADAR will not ask you to enter your PAN, application
                number, bank details or demat credentials to check allotment.
                Enter required information only on the verified official
                registrar portal.
              </p>
            </div>
          </div>

          <aside className="h-fit bg-[#eeede6] p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              How to check
            </p>

            <h2 className="mt-4 text-2xl font-semibold">
              Four steps to verify your result.
            </h2>

            <div className="mt-8 space-y-6">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="flex gap-4 border-t border-[#d4d4c9] pt-5"
                >
                  <span className="text-xs font-bold text-[#28734d]">
                    {step.number}
                  </span>

                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#77796f]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <div className="mt-10 border-l-2 border-[#a16b36] bg-[#efede5] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#a16b36]">
            Security reminder
          </p>

          <h3 className="mt-3 text-lg font-semibold">
            Never share sensitive details with unofficial websites.
          </h3>

          <p className="mt-2 max-w-3xl text-sm leading-7 text-[#686b62]">
            Use only the registrar or exchange website identified in official
            IPO documents. IPO RADAR is an informational platform and does not
            guarantee allotment or provide individual allotment confirmation.
          </p>
        </div>
      </section>
    </main>
  );
}
