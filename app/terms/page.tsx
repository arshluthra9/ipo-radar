import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="min-h-screen radar-interior radar-legal radar-content bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[3px] text-[#28734d]">Legal information</p>
        <h1 className="mt-5 text-4xl font-black md:text-6xl">Terms of Use</h1>
        <p className="mt-5 text-sm text-[#92938a]">Last updated: December 2026</p>
        <div className="mt-10 border-l-4 border-[#28734d] bg-white p-6">
          <p className="font-bold">Please read these terms before using IPO RADAR.</p>
          <p className="mt-3 leading-7 text-[#77786f]">By accessing the website, you agree to use it for lawful personal research and information purposes.</p>
        </div>
        <div className="mt-12 space-y-10 leading-8 text-[#686b62]">
          <section><h2 className="text-xl font-black text-[#20251f]">1. What IPO RADAR provides</h2><p className="mt-3">IPO RADAR is an independent information and research platform focused on Indian IPOs. It brings together issue details, dates, company information, subscription snapshots, unofficial grey market premium observations and personal tracking tools.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">2. No investment advice</h2><p className="mt-3">The website does not provide investment, legal, tax or financial advice, and does not recommend that you apply for, buy, hold or sell any security. You are responsible for your own research and decisions. Read official offer documents and assess the risks before investing.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">3. Data accuracy and availability</h2><p className="mt-3">Information may be delayed, incomplete, estimated, unverified or changed by the original source. Source labels and timestamps are provided where available. You must independently confirm important details against official exchange, regulator, issuer and registrar publications. IPO RADAR does not guarantee that every record is complete or current.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">4. Grey Market Premium</h2><p className="mt-3">GMP figures are unofficial observations collected from third-party sources. They are not exchange prices, official valuations or reliable predictions of listing performance. GMP may be inaccurate, stale, unavailable or manipulated. Do not rely on GMP alone when making an investment decision.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">5. Accounts and saved information</h2><p className="mt-3">You are responsible for maintaining the confidentiality of your account credentials and for activity carried out through your account. Keep your login details secure. Do not enter PAN, bank credentials, UPI PINs, card details or broker passwords into IPO RADAR.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">6. Acceptable use</h2><p className="mt-3">You must not misuse the website, attempt unauthorised access, interfere with its operation, submit malicious content, scrape the service in a way that disrupts it, or use the platform for unlawful purposes.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">7. Third-party sources and links</h2><p className="mt-3">IPO RADAR may link to external exchanges, regulators, issuers, registrars and data providers. Those websites are operated independently and are subject to their own terms. IPO RADAR is not responsible for their content or availability.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">8. Availability and changes</h2><p className="mt-3">Features may be changed, suspended or withdrawn to maintain or improve the service. We aim to keep the website available but do not guarantee uninterrupted access or error-free operation.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">9. Limitation</h2><p className="mt-3">To the extent permitted by applicable law, IPO RADAR is provided without warranties regarding accuracy, availability or suitability for a particular purpose. IPO RADAR is not responsible for investment losses or decisions made using information on the website. Nothing in these terms excludes liability that cannot legally be excluded.</p></section>
          <section><h2 className="text-xl font-black text-[#20251f]">10. Changes and contact</h2><p className="mt-3">These terms may be updated as the service changes. The latest version will appear on this page. For questions or support requests, use the <Link href="/contact" className="font-semibold text-[#28734d] underline">contact form</Link>.</p></section>
        </div>
        <div className="mt-14 flex flex-wrap gap-6 border-t border-[#deded4] pt-8">
          <Link href="/" className="text-sm font-bold text-[#28734d] hover:underline">Back to IPO RADAR</Link>
          <Link href="/privacy" className="text-sm font-bold text-[#28734d] hover:underline">Privacy Policy</Link>
          <Link href="/disclaimer" className="text-sm font-bold text-[#28734d] hover:underline">Disclaimer</Link>
          <Link href="/contact" className="text-sm font-bold text-[#28734d] hover:underline">Contact</Link>
        </div>
      </div>
    </main>
  );
}
