'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const primaryLinks = [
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
  { name: 'How It Works', href: '/how-it-works' },
  { name: 'Data & Sources', href: '/data-sources' },
  { name: 'About IPO RADAR', href: '/about' },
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
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const saved = window.localStorage.getItem('ipo-radar-theme');
    const preferred = saved === 'dark' || saved === 'light' ? saved : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(preferred);
    document.documentElement.dataset.theme = preferred;
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem('ipo-radar-theme', next);
  }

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
  const linkClass = (href: string) => `radar-nav-link ${isActive(href) ? 'active' : ''}`;
  const menuClass = (href: string) => `radar-menu-link ${isActive(href) ? 'active' : ''}`;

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
    <header className="radar-navbar sticky top-0 z-50">
      <div className="radar-navbar-inner mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-3.5">
        <Link href="/" className="radar-brand shrink-0 text-[23px] font-black tracking-[-1.5px]">IPO<span>RADAR</span></Link>
        <nav aria-label="Main navigation" className="radar-nav flex flex-1 flex-wrap items-center justify-center gap-x-7 gap-y-3">
          {primaryLinks.map((link) => <Link key={link.href} href={link.href} className={linkClass(link.href)}>{link.name}</Link>)}
          {dropdown('More', moreLinks)}
        </nav>
        <div className="radar-nav-actions flex shrink-0 items-center gap-3">
          <button type="button" onClick={toggleTheme} className="radar-theme-toggle" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? '☾' : '☀'}<span>{theme === 'light' ? 'Dark' : 'Light'}</span></button>
          {isAdmin && <Link href="/admin" className={linkClass('/admin')}>Admin</Link>}
          {isLoggedIn && dropdown('My Space', workspaceLinks, 'right')}
          {isLoggedIn ? <button type="button" onClick={handleSignOut} disabled={loggingOut} className="radar-auth-button disabled:opacity-60">{loggingOut ? 'Signing out…' : 'Sign out'}</button> : <Link href="/login" className="radar-login-button">Login</Link>}
        </div>
      </div>
    </header>
  );
}
