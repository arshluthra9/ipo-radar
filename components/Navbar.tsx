
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { name: 'Home', href: '/' },
  { name: 'IPO Calendar', href: '/calendar' },
  { name: 'Explore IPOs', href: '/explorer' },
  { name: 'GMP Tracker', href: '/gmp' },
  { name: 'Analyzer', href: '/analyzer' },
  { name: 'Allotment', href: '/allotment' },
  { name: 'Subscription', href: '/subscription' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Watchlist', href: '/watchlist' },
  { name: 'Learn', href: '/learn' },
  { name: 'News', href: '/news' },
  { name: 'About', href: '/about' },
  { name: 'How It Works', href: '/how-it-works' },
];

const accountLinks = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Login', href: '/login' },
];

export default function Navbar() {
  const pathname = usePathname();

  const linkClass = (href: string) => {
    const active =
      pathname === href ||
      (href !== '/' && pathname.startsWith(`${href}/`));

    return `border-b-2 pb-1 text-sm font-semibold transition ${
      active
        ? 'border-[#28734d] text-[#28734d]'
        : 'border-transparent text-[#686b62] hover:text-[#28734d]'
    }`;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#deded4] bg-[#f7f6f1]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
        <Link
          href="/"
          className="text-2xl font-black tracking-[-1.5px] text-[#20251f]"
        >
          IPO<span className="text-[#28734d]">RADAR</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(link.href)}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-5">
          {accountLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(link.href)}
            >
              {link.name}
            </Link>
          ))}

          <Link href="/admin" className={linkClass('/admin')}>
            Admin
          </Link>
        </div>
      </div>
    </header>
  );
}
