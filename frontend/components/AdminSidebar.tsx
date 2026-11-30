'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  Inbox,
  Clock,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  BarChart3,
  LogOut,
  ShieldAlert,
  UserCircle,
} from 'lucide-react';

export default function AdminSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();

  const currentStatus = searchParams.get('status');

  const navItems = [
    {
      name: 'Overview',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      active: pathname === '/admin/dashboard',
    },
    {
      name: 'All reports',
      href: '/admin/complaints',
      icon: Inbox,
      active: pathname.startsWith('/admin/complaints/') || (pathname === '/admin/complaints' && !currentStatus),
    },
    {
      name: 'Pending triage',
      href: '/admin/complaints?status=SUBMITTED',
      icon: Clock,
      active: pathname === '/admin/complaints' && currentStatus === 'SUBMITTED',
    },
    {
      name: 'In progress',
      href: '/admin/complaints?status=IN_PROGRESS',
      icon: RefreshCw,
      active: pathname === '/admin/complaints' && currentStatus === 'IN_PROGRESS',
    },
    {
      name: 'Resolved',
      href: '/admin/complaints?status=RESOLVED',
      icon: CheckCircle2,
      active: pathname === '/admin/complaints' && currentStatus === 'RESOLVED',
    },
    {
      name: 'AI Insights',
      href: '/admin/insights',
      icon: Sparkles,
      active: pathname === '/admin/insights',
    },
    {
      name: 'Analytics',
      href: '/admin/analytics',
      icon: BarChart3,
      active: pathname === '/admin/analytics',
    },
  ];

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-body">
        <Link href="/" className="admin-brand"><img src="/civicai-logo.png" alt="CivicAI home" /></Link>
        {/* Officer Profile Badge */}
        <div className="admin-officer p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-500 text-slate-950 flex items-center justify-center font-bold text-sm shadow">
            {user?.name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-white truncate">{user?.name}</h4>
            <span className="inline-block text-[10px] font-semibold text-teal-400 uppercase tracking-wider">
              {user?.role} Officer
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="admin-navigation" aria-label="Admin navigation">
          {navItems.map(({ name, href, icon: Icon, active }) => (
            <Link key={name} href={href} aria-current={active ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Footer link / logout */}
      <div className="admin-sidebar-actions">
        <Link href="/profile" className="flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white">
          <UserCircle className="w-4 h-4" aria-hidden="true" />
          <span>Profile</span>
        </Link>
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ShieldAlert className="w-4 h-4 text-teal-400" />
          <span>Citizen view</span>
        </Link>
        <button
          type="button" onClick={() => logout()}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-slate-800 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
