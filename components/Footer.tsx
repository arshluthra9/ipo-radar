
import Link from 'next/link';

const footerLinks = [
  { name: 'IPO Calendar', href: '/calendar' },
  { name: 'Contact', href: '/contact' },
  { name: 'Terms of Use', href: '/terms' },
  { name: 'GMP Tracker', href: '/gmp' },
  { name: 'Compare IPOs', href: '/compare' },
  { name: 'Data & Sources', href: '/data-sources' },
  { name: 'About', href: '/about' },
  { name: 'How It Works', href: '/how-it-works' },
  { name: 'Learn', href: '/learn' },
  { name: 'News', href: '/news' },
  { name: 'Disclaimer', href: '/disclaimer' },
  { name: 'Privacy Policy', href: '/privacy' },
];

export default function Footer() {
  return (
    <footer className="radar-footer border-t border-[#dce8df] bg-[#f4f8f5] text-[#17231d]">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl border border-[#dce8df] bg-white px-4 py-2 text-2xl font-black tracking-[-1.5px] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              IPO<span className="text-[#28734d]">RADAR</span>
            </Link>

            <p className="mt-3 text-sm leading-6 text-[#686b62]">
              See the opportunity. Understand the risk.
              Research IPOs, understand market activity and
              make more informed investment decisions.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider">
              Explore
            </h3>

            <div className="grid grid-cols-2 gap-x-8 gap-y-3">
              {footerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-2 py-1.5 text-sm text-[#64736a] transition duration-150 hover:bg-[#edf5ef] hover:text-[#08783a]"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[#dce8df] pt-6">
          <p className="text-xs leading-5 text-[#77796f]">
            IPO RADAR is an independent IPO research and
            information platform. Information is provided
            for educational purposes only and is not
            investment advice. Always verify information
            through official sources before investing.
          </p>

          <p className="mt-4 text-xs leading-5 text-[#77796f]">
            IPO master data includes secondary-source records from{' '}
            <a href="https://ipos.markets/data" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#28734d]">ipos.markets</a>.
            Some records and figures remain unverified; check the source labels and official filings.
          </p>

          <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-[#77796f]">
              © {new Date().getFullYear()} IPO RADAR. All rights reserved.
            </p>

            <p className="text-xs font-medium text-[#686b62]">
              Designed &amp; Developed by{' '}
              <span className="font-bold text-[#28734d]">
                Arshpreet Singh Luthra
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
