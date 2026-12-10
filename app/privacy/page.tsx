import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
          Legal information
        </p>

        <h1 className="mt-5 text-4xl font-black md:text-6xl">Privacy Policy</h1>

        <p className="mt-5 text-sm text-[#92938a]">
          Last updated: December 2026
        </p>

        <div className="mt-10 border-l-4 border-[#28734d] bg-white p-6">
          <p className="font-bold">Your privacy matters.</p>
          <p className="mt-3 leading-7 text-[#77786f]">
            This policy describes how IPO RADAR intends to handle information
            when account registration and data storage become operational.
          </p>
        </div>

        <div className="mt-12 space-y-10 leading-8 text-[#686b62]">
          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              1. Information we may collect
            </h2>
            <p className="mt-3">
              When account features are enabled, we may collect information such
              as your name, email address, account credentials and information
              you choose to add to your watchlist or portfolio.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              2. How information may be used
            </h2>
            <p className="mt-3">
              Account information may be used to create and maintain your
              account, provide dashboard features, save your preferences,
              maintain your watchlist and display your investment records.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              3. Data storage and security
            </h2>
            <p className="mt-3">
              We plan to use Supabase for authentication and database storage.
              Appropriate access controls and database security policies will be
              implemented before personal account data is stored.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">4. Passwords</h2>
            <p className="mt-3">
              Once authentication is connected, passwords will be handled
              through the authentication provider. IPO RADAR should not store
              plain-text passwords.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              5. Sensitive financial information
            </h2>
            <p className="mt-3">
              IPO RADAR does not need your banking passwords, UPI PIN, card
              details or broker login credentials. Do not enter these details
              into the website.
            </p>
            <p className="mt-3">
              For allotment checks, users should enter sensitive identifiers
              such as PAN directly on the official registrar website, not submit
              them to IPO RADAR.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              6. Third-party services
            </h2>
            <p className="mt-3">
              The website may rely on services such as hosting, authentication
              and market-data providers. Those providers may process certain
              technical information under their own privacy policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              7. Cookies and technical information
            </h2>
            <p className="mt-3">
              The operational website may use essential cookies or similar
              technologies for authentication, security and website
              functionality. Any additional analytics or tracking tools should
              be disclosed when introduced.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              8. Data retention and deletion
            </h2>
            <p className="mt-3">
              Account information and saved records may be retained while an
              account remains active. Account deletion and data-retention
              procedures will be provided when account features are operational,
              subject to applicable legal requirements.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              9. Policy updates
            </h2>
            <p className="mt-3">
              This policy may be updated as website features and data practices
              change. The latest version will be published on this page with an
              updated revision date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">10. Contact</h2>
            <p className="mt-3">
              Contact information will be published here when an official
              support channel is established.
            </p>
          </section>
        </div>

        <div className="mt-14 border-t border-[#deded4] pt-8">
          <Link href="/" className="text-sm font-bold text-[#28734d]">
            ← Back to IPO RADAR
          </Link>
        </div>
      </div>
    </main>
  );
}
