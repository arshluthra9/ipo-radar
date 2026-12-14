'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const primaryLinks = [
  { name: 'Home', href: '/' },
  { name: 'Explore IPOs', href: '/explorer' },
  {
    name: 'Market',
    href: '/calendar',
    items: [
      { name: 'IPO Calendar', href: '/calendar' },
      { name: 'GMP Tracker', href: '/gmp' },
      { name: 'Subscription', href: '/subscription' },
      { name: 'Allotment', href: '/allotment' },
    ],
  },
  {
    name: 'Analysis',
    href: '/analyzer',
    items: [
      { name: 'IPO Analyzer', href: '/analyzer' },
      { name: 'Compare IPOs', href: '/compare' },
    ],
  },
  {
    name: 'Learn',
    href: '/learn',
    items: [
      { name: 'Learn', href: '/learn' },
      { name: 'News', href: '/news' },
      { name: 'About', href: '/about' },
      { name: 'How It Works', href: '/how-it-works' },
      { name: 'Data & Sources', href: '/data-sources' },
    ],
  },
];

const workspaceLinks = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Watchlist', href: '/watchlist' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;

    const closeOnOutsideInteraction = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest('[data-nav-menu]')) {
        setOpenMenu(null);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };

    document.addEventListener('pointerdown', closeOnOutsideInteraction);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideInteraction);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openMenu]);

  useEffect(() => {
    let active = true;

    async function checkAdmin(userId: string | null) {
      if (!userId) {
        if (active) setIsAdmin(false);
        return;
      }

      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle();

      if (active) setIsAdmin(!error && Boolean(data));
    }

    supabase.auth.getUser().then(({ data }) => checkAdmin(data.user?.id ?? null));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void checkAdmin(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

  const linkClass = (href: string) =>
    `border-b-2 pb-1 text-sm font-semibold transition ${
      isActive(href)
        ? 'border-[#28734d] text-[#28734d]'
        : 'border-transparent text-[#686b62] hover:text-[#28734d]'
    }`;

  const menuClass = (href: string) =>
    `block rounded-lg px-3 py-2 text-sm transition hover:bg-[#edf1e9] hover:text-[#28734d] ${
      isActive(href) ? 'font-semibold text-[#28734d]' : 'text-[#454a42]'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-[#deded4] bg-[#f7f6f1]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4">
        <Link
          href="/"
          className="shrink-0 text-2xl font-black tracking-[-1.5px] text-[#20251f]"
        >
          IPO<span className="text-[#28734d]">RADAR</span>
        </Link>

        <nav aria-label="Main navigation" className="flex flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {primaryLinks.map((link) =>
            link.items ? (
              <div key={link.name} className="relative" data-nav-menu>
                <button
                  type="button"
                  aria-expanded={openMenu === link.name}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu((current) => current === link.name ? null : link.name)}
                  className={`flex cursor-pointer items-center gap-1 border-b-2 pb-1 text-sm font-semibold transition ${
                    link.items.some((item) => isActive(item.href))
                      ? 'border-[#28734d] text-[#28734d]'
                      : 'border-transparent text-[#686b62] hover:text-[#28734d]'
                  }`}
                >
                  {link.name}
                  <span aria-hidden="true" className="text-xs">⌄</span>
                </button>
                {openMenu === link.name && (
                  <div className="absolute left-0 top-full z-50 mt-3 min-w-48 rounded-xl border border-[#deded4] bg-white p-2 shadow-xl">
                    {link.items.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setOpenMenu(null)} className={menuClass(item.href)}>
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link key={link.href} href={link.href} className={linkClass(link.href)}>
                {link.name}
              </Link>
            ),
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-4">
          {isAdmin && (
            <Link href="/admin" className={linkClass('/admin')}>
              Admin
            </Link>
          )}
          <div className="relative" data-nav-menu>
            <button
              type="button"
              aria-expanded={openMenu === 'workspace'}
              aria-haspopup="true"
              onClick={() => setOpenMenu((current) => current === 'workspace' ? null : 'workspace')}
              className={`flex cursor-pointer items-center gap-1 border-b-2 pb-1 text-sm font-semibold transition ${
                workspaceLinks.some((item) => isActive(item.href))
                  ? 'border-[#28734d] text-[#28734d]'
                  : 'border-transparent text-[#686b62] hover:text-[#28734d]'
              }`}
            >
              My Workspace
              <span aria-hidden="true" className="text-xs">⌄</span>
            </button>
            {openMenu === 'workspace' && (
              <div className="absolute right-0 top-full z-50 mt-3 min-w-48 rounded-xl border border-[#deded4] bg-white p-2 shadow-xl">
                {workspaceLinks.map((item) => (
                  <Link key={item.href} href={item.href} onClick={() => setOpenMenu(null)} className={menuClass(item.href)}>
                    {item.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/login"
            className="rounded-lg bg-[#28734d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#205d3e]"
          >
            Login
          </Link>
        </div>
      </div>
    </header>
  );
}
