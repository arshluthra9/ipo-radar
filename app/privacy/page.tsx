import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen radar-interior radar-legal radar-content bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">Legal information</p>
        <h1 className="mt-5 text-4xl font-black md:text-6xl">Privacy Policy</h1>
        <p className="mt-5 text-sm text-[#92938a]">Last updated: December 2026</p>

        <div className="mt-10 border-l-4 border-[#28734d] bg-white p-6">
          <p className="font-bold">Your information stays private.</p>
          <p className="mt-3 leading-7 text-[#77786f]">
            This policy explains what IPO RADAR stores when you use its public research pages, create an account, save a watchlist or record portfolio holdings, or send a support request.
          </p>
        </div>

        <div className="mt-12 space-y-10 leading-8 text-[#686b62]">
          <section>
            <h2 className="text-xl font-black text-[#20251f]">1. Information we collect</h2>
            <p className="mt-3">If you create an account, our authentication provider processes your email address, account identifier and authentication/session information. You may also choose to provide basic profile details.</p>
            <p className="mt-3">If you use account features, IPO RADAR stores the IPOs you add to your watchlist, any notes you write, and portfolio entries you choose to record, such as company name, share quantity, purchase price and the current price you enter.</p>
            <p className="mt-3">If you use the contact form, we store the name, email address, topic and message you submit. If you are signed in, the request may also be associated with your account identifier.</p>
            <p className="mt-3">Hosting and infrastructure providers may process technical information such as request logs, device/browser details and security events to operate and protect the service.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">2. How information is used</h2>
            <p className="mt-3">Information is used to authenticate accounts, provide saved watchlist and portfolio features, respond to support or privacy requests, maintain website security, and operate and improve IPO RADAR.</p>
            <p className="mt-3">We do not sell personal information or use account information for targeted advertising.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">3. Storage and service providers</h2>
            <p className="mt-3">IPO RADAR uses Supabase for authentication and database services and Vercel for website hosting and deployment. These providers process information as needed to provide their services and are subject to their own terms and privacy policies.</p>
            <p className="mt-3">IPO research data is collected from third-party information sources. If you follow an external source link, that external website applies its own privacy practices. IPO RADAR does not send your watchlist or portfolio details to those source websites.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">4. Cookies and technical data</h2>
            <p className="mt-3">Essential cookies or similar technologies are used to maintain authentication sessions and secure website functionality. The application does not intentionally use advertising cookies. Infrastructure providers may maintain technical logs for security, reliability and troubleshooting.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">5. Sensitive financial information</h2>
            <p className="mt-3">IPO RADAR does not ask for your PAN, bank account details, UPI PIN, card details, broker password or demat login credentials. Do not submit these details through the website or contact form.</p>
            <p className="mt-3">For allotment checks, enter sensitive identifiers only on the official registrar or exchange website after confirming that it is genuine.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">6. Access and security</h2>
            <p className="mt-3">Watchlist and portfolio records are protected by database access policies intended to restrict them to the account that owns them. Support requests are available to authorised site administrators and are not publicly listed.</p>
            <p className="mt-3">We use access controls and reasonable technical safeguards, but no internet service can guarantee absolute security.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">7. Retention and deletion requests</h2>
            <p className="mt-3">Account and saved records are retained while needed to provide the service. IPO RADAR does not currently provide a self-service account deletion button. You can request account deletion, correction or removal of personal information through the contact form. Requests are reviewed and processed manually; limited information may remain in security logs or backups for a period required for operational or legal purposes.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">8. Your choices</h2>
            <p className="mt-3">You can choose not to create an account and still use public IPO research pages. You can avoid entering optional portfolio or watchlist information, sign out of your account, and submit a privacy request if you want us to review personal information associated with your account.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">9. Policy updates</h2>
            <p className="mt-3">This policy may be updated when website features or data practices change. The latest version and revision date will be published on this page.</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-[#20251f]">10. Contact and privacy requests</h2>
            <p className="mt-3">For questions, corrections or account/privacy requests, use the <Link href="/contact" className="font-semibold text-[#28734d] underline">IPO RADAR contact form</Link>. Do not include passwords, PAN, bank details or other sensitive financial credentials in your message.</p>
          </section>
        </div>

        <div className="mt-14 flex flex-wrap gap-6 border-t border-[#deded4] pt-8">
          <Link href="/" className="text-sm font-bold text-[#28734d] hover:underline">Back to IPO RADAR</Link>
          <Link href="/disclaimer" className="text-sm font-bold text-[#28734d] hover:underline">Disclaimer</Link>
          <Link href="/terms" className="text-sm font-bold text-[#28734d] hover:underline">Terms of Use</Link>
          <Link href="/contact" className="text-sm font-bold text-[#28734d] hover:underline">Contact</Link>
        </div>
      </div>
    </main>
  );
}
