
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen radar-interior radar-legal radar-content bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
          Legal information
        </p>

        <h1 className="mt-5 text-4xl font-black md:text-6xl">
          Privacy Policy
        </h1>

        <p className="mt-5 text-sm text-[#92938a]">
          Last updated: December 2026
        </p>

        <div className="mt-10 border-l-4 border-[#28734d] bg-white p-6">
          <p className="font-bold">Your privacy matters.</p>
          <p className="mt-3 leading-7 text-[#77786f]">
            This policy explains how IPO RADAR handles information associated
            with account registration and website features. Some data practices
            and account-management procedures are still being finalised.
          </p>
        </div>

        <div className="mt-12 space-y-10 leading-8 text-[#686b62]">
          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              1. Information we may collect
            </h2>
            <p className="mt-3">
              When you register or use account features, information may
              include your name, email address, authentication-related account
              information and records you choose to add to your watchlist or
              portfolio.
            </p>
            <p className="mt-3">
              Technical information required to operate and secure the website
              may also be processed by the services used to host and operate
              the platform.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              2. How information may be used
            </h2>
            <p className="mt-3">
              Information may be used to create and maintain your account,
              provide dashboard features, authenticate access, save your
              preferences, maintain your watchlist and display your investment
              records.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              3. Data storage and security
            </h2>
            <p className="mt-3">
              IPO RADAR uses Supabase for authentication and certain database
              features. Access controls and database security policies are
              intended to restrict access to account information.
            </p>
            <p className="mt-3">
              Security measures are reviewed as the platform develops. No
              internet-based service can guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              4. Passwords
            </h2>
            <p className="mt-3">
              Account passwords are handled through the authentication
              provider. IPO RADAR is not intended to store passwords in
              plain-text form. Never share your password with anyone.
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
              For allotment checks, enter sensitive identifiers such as PAN
              directly on the official registrar website. Do not submit them
              to IPO RADAR.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              6. Third-party services
            </h2>
            <p className="mt-3">
              The website relies on third-party services for hosting,
              authentication and database functionality. Additional services,
              including data providers, may be introduced as the platform
              develops. Those providers may process information under their
              own privacy policies and terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              7. Cookies and technical information
            </h2>
            <p className="mt-3">
              Essential cookies or similar technologies may be used for
              authentication, security and website functionality. Any
              additional analytics or tracking tools introduced in the future
              should be disclosed through an updated policy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              8. Data retention and deletion
            </h2>
            <p className="mt-3">
              Account information and saved records may be retained while an
              account remains active. Account deletion and data-retention
              procedures are subject to the platform capabilities and
              applicable legal requirements.
            </p>
            <p className="mt-3">
              Specific account deletion procedures will be clarified as
              account-management features are completed.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              9. Policy updates
            </h2>
            <p className="mt-3">
              This policy may be updated as website features and data practices
              change. The latest version will be published on this page with
              an updated revision date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">
              10. Contact
            </h2>
            <p className="mt-3">
              Contact information will be published here when an official
              support channel is established.
            </p>
          </section>
        </div>

        <div className="mt-14 flex flex-wrap gap-6 border-t border-[#deded4] pt-8">
          <Link
            href="/"
            className="text-sm font-bold text-[#28734d] hover:underline"
          >
            Back to IPO RADAR
          </Link>

          <Link
            href="/disclaimer"
            className="text-sm font-bold text-[#28734d] hover:underline"
          >
            Disclaimer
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
