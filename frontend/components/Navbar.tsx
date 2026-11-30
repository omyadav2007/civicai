'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const dashboard = user?.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
  const close = () => setOpen(false);
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <nav className="site-navbar" aria-label="Main navigation">
    <div className="nav-inner home-container">
      <Link href="/" className="nav-brand" aria-label="CivicAI home"><img src="/civicai-logo.png" alt="CivicAI" /></Link>
      <div className="nav-desktop">
        <Link href="/#how-it-works">How it works</Link>
        {user && <Link href={dashboard}>{user.role === 'ADMIN' ? 'Admin dashboard' : 'My reports'}</Link>}
      </div>
      <div className="nav-desktop nav-account">
        {!isLoading && (user ? <><Link href="/profile">Profile</Link><button type="button" onClick={() => logout()}>Log out</button><Link className="nav-cta" href={user.role === 'ADMIN' ? dashboard : '/complaints/new'}>{user.role === 'ADMIN' ? 'Dashboard' : 'Report an issue'}</Link></> : <><Link href="/login">Log in</Link><Link className="nav-cta" href="/register">Get started</Link></>)}
      </div>
      <button ref={menuButton} type="button" className="nav-menu-toggle" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? <X size={24} /> : <Menu size={24} />}</button>
    </div>
    {open && <div id="mobile-navigation" className="nav-mobile"><Link onClick={close} href="/">Home</Link><Link onClick={close} href="/#how-it-works">How it works</Link>{!isLoading && (user ? <><Link onClick={close} href={dashboard}>{user.role === 'ADMIN' ? 'Admin dashboard' : 'My reports'}</Link>{user.role !== 'ADMIN' && <Link onClick={close} href="/complaints/new">Report an issue</Link>}<Link onClick={close} href="/profile">Profile</Link><button type="button" onClick={() => { close(); logout(); }}>Log out</button></> : <><Link onClick={close} href="/login">Log in</Link><Link onClick={close} href="/register">Get started</Link></>)}</div>}
  </nav>;
}
