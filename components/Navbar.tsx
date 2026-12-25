'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const primaryLinks = [
  { name: 'Home', href: '/' },
  { name: 'IPO Calendar', href: '/calendar' },
  { name: 'Explore IPOs', href: '/explorer' },
  { name: 'GMP Tracker', href: '/gmp' },
];

const moreLinks = [
  { name: 'IPO Analyzer', href: '/analyzer' },
  { name: 'Compare IPOs', href: '/compare' },
  { name: 'Subscription', href: '/subscription' },
  { name: 'Allotment', href: '/allotment' },
  { name: 'Learn', href: '/learn' },
  { name: 'News', href: '/news' },
  { name: 'About', href: '/about' },
  { name: 'How It Works', href: '/how-it-works' },
  { name: 'Data & Sources', href: '/data-sources' },
];

const workspaceLinks = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Watchlist', href: '/watchlist' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => setOpenMenu(null), [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const closeOnOutsideInteraction = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest('[data-nav-menu]')) setOpenMenu(null);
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
        if (active) { setIsAdmin(false); setIsLoggedIn(false); }
        return;
      }
      if (active) setIsLoggedIn(true);
      const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle();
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

  async function handleSignOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) return;
    setIsLoggedIn(false);
    setIsAdmin(false);
    setOpenMenu(null);
    router.push('/');
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
  const linkClass = (href: string) => `border-b-2 pb-1 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28734d] ${isActive(href) ? 'border-[#28734d] text-[#28734d]' : 'border-transparent text-[#686b62] hover:text-[#28734d]'}`;
  const menuClass = (href: string) => `block rounded-lg px-3 py-2 text-sm transition hover:bg-[#edf1e9] hover:text-[#28734d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28734d] ${isActive(href) ? 'font-semibold text-[#28734d]' : 'text-[#454a42]'}`;

  function dropdown(name: string, links: {name:string;href:string}[], align: 'left'|'right' = 'left') {
    const active = links.some((item) => isActive(item.href));
    return (
      <div className="relative" data-nav-menu>
        <button type="button" aria-expanded={openMenu === name} aria-haspopup="true" onClick={() => setOpenMenu((current) => current === name ? null : name)} className={`flex items-center gap-1 border-b-2 pb-1 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28734d] ${active ? 'border-[#28734d] text-[#28734d]' : 'border-transparent text-[#686b62] hover:text-[#28734d]'}`}>
          {name}<span aria-hidden="true" className="text-xs">⌄</span>
        </button>
        {openMenu === name && <div className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-50 mt-3 min-w-48 rounded-xl border border-[#deded4] bg-white p-2 shadow-xl`}>
          {links.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpenMenu(null)} className={menuClass(item.href)}>{item.name}</Link>)}
        </div>}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#deded4] bg-[#f7f6f1]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4">
        <Link href="/" className="shrink-0 text-2xl font-black tracking-[-1.5px] text-[#20251f]">IPO<span className="text-[#28734d]">RADAR</span></Link>
        <nav aria-label="Main navigation" className="flex flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {primaryLinks.map((link) => <Link key={link.href} href={link.href} className={linkClass(link.href)}>{link.name}</Link>)}
          {dropdown('More', moreLinks)}
        </nav>
        <div className="flex shrink-0 items-center gap-4">
          {isAdmin && <Link href="/admin" className={linkClass('/admin')}>Admin</Link>}
          {dropdown('My Workspace', workspaceLinks, 'right')}
          {isLoggedIn ? <button type="button" onClick={handleSignOut} disabled={loggingOut} className="rounded-lg border border-[#deded4] px-4 py-2 text-sm font-semibold text-[#454a42] transition hover:bg-white disabled:opacity-60">{loggingOut ? 'Signing out…' : 'Sign out'}</button> : <Link href="/login" className="rounded-lg bg-[#28734d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#205d3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#28734d]">Login</Link>}
        </div>
      </div>
    </header>
  );
}
