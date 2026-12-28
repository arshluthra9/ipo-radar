'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const primaryLinks = [
  { name: 'Home', href: '/', icon: 'home' },
  { name: 'Explore', href: '/explorer', icon: 'compass' },
  { name: 'GMP', href: '/gmp', icon: 'chart' },
  { name: 'Analyzer', href: '/analyzer', icon: 'activity' },
  { name: 'Learn', href: '/learn', icon: 'book' },
];

const moreLinks = [
  { name: 'IPO Calendar', href: '/calendar' },
  { name: 'Subscription', href: '/subscription' },
  { name: 'Compare IPOs', href: '/compare' },
  { name: 'Allotment', href: '/allotment' },
  { name: 'News', href: '/news' },
];

const workspaceLinks = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Watchlist', href: '/watchlist' },
];

function DockIcon({ name }: { name: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'home': return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9v11h13V9M9.5 20v-6h5v6" /></svg>;
    case 'compass': return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.5 5.1-5.1 2.5 2.5-5.1 5.1-2.5Z" /></svg>;
    case 'chart': return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 19V5M4 19h16" /><path d="m7 15 4-4 3 2 5-6" /><path d="M15.5 7H19v3.5" /></svg>;
    case 'activity': return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M3 12h4l3-8 4 16 3-8h4" /></svg>;
    case 'book': return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" /><path d="M4 6v14a2 2 0 0 1 2-2h14M8 7h8M8 11h7" /></svg>;
    default: return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></svg>;
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [soundsEnabled, setSoundsEnabled] = useState(true);

  useEffect(() => {
    try { setSoundsEnabled(window.localStorage.getItem('ipo-radar-sounds') !== 'off'); } catch { setSoundsEnabled(true); }
  }, []);

  function toggleSounds() {
    setSoundsEnabled(current => {
      const next = !current;
      try { window.localStorage.setItem('ipo-radar-sounds', next ? 'on' : 'off'); } catch {}
      return next;
    });
  }

  useEffect(() => setOpenMenu(false), [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const closeOnOutsideInteraction = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest('[data-dock-menu]')) setOpenMenu(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(false);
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
    setOpenMenu(false);
    router.push('/');
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
  const moreIsActive = moreLinks.some(item => isActive(item.href)) || workspaceLinks.some(item => isActive(item.href)) || isActive('/admin');
  const activeIndex = primaryLinks.findIndex(item => isActive(item.href));
  const indicatorIndex = activeIndex >= 0 ? activeIndex : (moreIsActive || openMenu ? 5 : 0);

  return (
    <header className="radar-navbar radar-dock-shell" aria-label="Site navigation">
      <nav className="radar-dock" aria-label="Main navigation">
        <span className="radar-dock-indicator" aria-hidden="true" style={{ "--active-index": indicatorIndex } as React.CSSProperties} />
        {primaryLinks.map(item => {
          const active = isActive(item.href);
          return (
            <Link key={item.href} href={item.href} aria-label={item.name} aria-current={active ? 'page' : undefined} className={`radar-dock-item ${active ? 'active' : ''}`}>
              <span className="radar-dock-icon"><DockIcon name={item.icon} /></span>
              <span className="radar-dock-label">{item.name}</span>
            </Link>
          );
        })}
        <div className="radar-dock-more" data-dock-menu>
          <button type="button" aria-label="More navigation" aria-expanded={openMenu} aria-haspopup="true" onClick={() => setOpenMenu(value => !value)} className={`radar-dock-item ${moreIsActive || openMenu ? 'active' : ''}`}>
            <span className="radar-dock-icon"><DockIcon name="more" /></span>
            <span className="radar-dock-label">More</span>
          </button>
          {openMenu && (
            <div className="radar-dock-popover">
              <p className="radar-dock-popover-label">EXPLORE IPO RADAR</p>
              {moreLinks.map(item => <Link key={item.href} href={item.href} onClick={() => setOpenMenu(false)} className={`radar-dock-popover-link ${isActive(item.href) ? 'active' : ''}`}>{item.name}</Link>)}
              {(isLoggedIn || isAdmin) && <><div className="radar-dock-divider" /><p className="radar-dock-popover-label">YOUR WORKSPACE</p></>}
              {isLoggedIn && workspaceLinks.map(item => <Link key={item.href} href={item.href} onClick={() => setOpenMenu(false)} className={`radar-dock-popover-link ${isActive(item.href) ? 'active' : ''}`}>{item.name}</Link>)}
              {isAdmin && <><Link href="/admin" onClick={() => setOpenMenu(false)} className={`radar-dock-popover-link ${isActive('/admin') ? 'active' : ''}`}>Admin</Link><Link href="/admin/support" onClick={() => setOpenMenu(false)} className={`radar-dock-popover-link ${isActive('/admin/support') ? 'active' : ''}`}>Support Inbox</Link></>}
              <div className="radar-dock-divider" />
              <button type="button" role="switch" aria-checked={soundsEnabled} onClick={toggleSounds} className="radar-dock-popover-link">Sound effects <span style={{ float: 'right', color: soundsEnabled ? '#28734d' : '#888' }}>{soundsEnabled ? 'On' : 'Off'}</span></button>
              <div className="radar-dock-divider" />
              {isLoggedIn
                ? <button type="button" disabled={loggingOut} onClick={handleSignOut} className="radar-dock-popover-link radar-dock-signout">{loggingOut ? 'Signing out…' : 'Sign out'}</button>
                : <Link href="/login" onClick={() => setOpenMenu(false)} className="radar-dock-popover-link radar-dock-login">Login / Sign up</Link>}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
