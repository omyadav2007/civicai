'use client';

import { authPath } from '@/lib/report-navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function Footer() {
  const pathname = usePathname();
  const { user } = useAuth();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  const report = user ? '/complaints/new' : authPath('login', '/complaints/new');
  const track = user ? (user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard') : authPath('login', '/dashboard');
  return <footer className="civic-footer"><div className="home-container footer-inner"><div><Link href="/" className="footer-brand" aria-label="CivicAI home"><img src="/civicai-logo.png" alt="CivicAI" /></Link></div><nav aria-label="Footer navigation"><Link href="/#how-it-works">How it works</Link><Link href={report}>Report an issue</Link><Link href={track}>Track a report</Link></nav></div><div className="home-container footer-bottom"><span>&copy; {new Date().getFullYear()} CivicAI</span></div></footer>;
}
